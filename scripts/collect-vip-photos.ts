// 写真がない・リンク切れの芸人とグループの写真を日本タレント名鑑（https://www.vip-times.co.jp/）から取得し、
// public/images/photos/vip-<ノードID>.webp と data/vip-photos.json に保存する。
// 名鑑の写真は無断転載が禁じられている。VIPタイムズ社の許諾の範囲で使うこと。
//   npx tsx scripts/collect-vip-photos.ts list [--minutes 分]  名鑑の一覧を tmp/vip-list.json に集める
//   npx tsx scripts/collect-vip-photos.ts photos               一覧と照合し、一致した人の写真を保存する
// list は、対象の名前によく出る文字から順に「その文字を含む名前」を検索してページを送る。
// 1人ずつ検索するより桁違いに少ないリクエストで済む。1件ずつ順に取り、間に1秒あける。途中で止めても続きから再開する。
// photos は要 cwebp（apt install webp / brew install webp）
import {
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { fileURLToPath } from "node:url"
import { db } from "@/lib/db"
import type { FallbackPhotosDump } from "@/lib/fallback-photos"
import {
  lastVipPage,
  matchVip,
  parseVipList,
  vipKey,
  vipPage,
  type VipTalent,
} from "@/lib/vip-photos"
import { toWebp } from "./to-webp.mjs"
import { sleep } from "./wikipedia"

const path = (p: string) => fileURLToPath(new URL(p, import.meta.url))
const OUT = path("../data/vip-photos.json")
const LIST = path("../tmp/vip-list.json")
const TMP = path("../tmp/photos/")
const PHOTOS = path("../public/images/photos/")
// 使わない写真（別人など）。ノードID
const EXCLUDED = new Set<string>([
  "g:yoshimoto-m1-41328", // ばいそん（同名の別コンビ）
  // 同名で、本人と確かめられなかった人
  "p:ohtapro-m1-43046-1", // ヨリー
  "p:shochiku-m1-33108-1", // ゆうたろう
  "p:a-un-m1-39707-1", // 平野翔太
  "p:raffine-m1-12435-2", // 金魚
])

const get = async (url: string) => {
  for (let n = 0; ; n++) {
    let reason: string
    try {
      const res = await fetch(url, {
        headers: { "User-Agent": "geinin-research/0.1 (geinin.reload.co.jp)" },
        signal: AbortSignal.timeout(40000),
      })
      await sleep(1000)
      if (res.ok) return res
      reason = String(res.status)
    } catch (e) {
      reason = (e as Error).message
    }
    if (n >= 1 || reason === "404") throw new Error(`${reason} ${url}`)
    await sleep(15000)
  }
}

const everyone = [
  ...db.people.map((p) => ({ ...p, id: `p:${p.id}`, birth: p.birth_date })),
  ...db.groups.map((g) => ({ ...g, id: `g:${g.id}`, birth: null })),
]
const targets = everyone.filter((e) => !e.photo_url && !EXCLUDED.has(e.id))

type List = {
  // 検索した文字 → 取り終えたページ数と全ページ数
  searched: Record<string, { done: number; last: number }>
  talents: Record<string, VipTalent>
  // サーバーのエラーで取れず、飛ばしたページ（「文字 ページ」）
  skipped?: string[]
}
const loadList = (): List =>
  existsSync(LIST)
    ? JSON.parse(readFileSync(LIST, "utf8"))
    : { searched: {}, talents: {} }

const collectList = async (minutes: number) => {
  const until = Date.now() + minutes * 60000
  const list = loadList()
  mkdirSync(TMP, { recursive: true })
  let failures = 0
  const finished = (c: string) => {
    const s = list.searched[c]
    return !!s && s.done >= s.last
  }
  // M-1 予選の名簿にしかいない組は名鑑にほぼ載らないので、検索する文字を選ぶときは数えない
  const names = targets
    .filter((t) => !/-m1-|^[pg]:m1-/.test(t.id))
    .map((t) => [...new Set(vipKey(t.name))])
  while (Date.now() < until) {
    // まだ調べていない名前に最も多く出る文字
    const count = new Map<string, number>()
    for (const chars of names)
      if (!chars.some(finished))
        for (const c of chars)
          if (/[\p{L}\p{N}ー]/u.test(c)) count.set(c, (count.get(c) ?? 0) + 1)
    const [next] = [...count].sort((a, b) => b[1] - a[1])
    if (!next) return console.log("すべての名前を調べ終えた")
    const [c, n] = next
    const s = (list.searched[c] ??= { done: 0, last: 1 })
    while (s.done < s.last && Date.now() < until) {
      const page = s.done + 1
      const url = `https://www.vip-times.co.jp/?${new URLSearchParams({
        s: "",
        sc: "st",
        w: c,
        ...(page > 1 && { paged: String(page) }),
      })}`
      let res: Response
      try {
        res = await get(url)
        failures = 0
      } catch (e) {
        // 特定のページだけ 500 になることがあるので飛ばす。続けて失敗するなら
        // サーバーの不調とみて、負荷をかけないよう止める
        console.warn(`取得失敗: ${(e as Error).message}`)
        if (++failures >= 3 || page === 1) throw e
        ;(list.skipped ??= []).push(`${c} ${page}`)
        s.done = page
        continue
      }
      const html = await res.text()
      const found = parseVipList(html)
      for (const t of found) list.talents[t.id] = t
      s.done = page
      s.last = found.length ? Math.max(s.last, lastVipPage(html)) : page
      writeFileSync(LIST, JSON.stringify(list))
    }
    const hits = matchVip(targets, everyone, Object.values(list.talents))
    console.log(
      `「${c}」${s.done}/${s.last}ページ（対象${n}件）: 名鑑 ${Object.keys(list.talents).length}件 / 一致 ${hits.length}件`
    )
  }
  console.log("時間切れ。再実行すると続きから集める")
}

const collectPhotos = async () => {
  const dump: FallbackPhotosDump = existsSync(OUT)
    ? JSON.parse(readFileSync(OUT, "utf8"))
    : { fetched_at: "", nodes: {} }
  const hits = matchVip(targets, everyone, Object.values(loadList().talents))
  console.log(`一致 ${hits.length}件`)
  mkdirSync(TMP, { recursive: true })
  let added = 0
  const save = () => writeFileSync(OUT, `${JSON.stringify(dump, null, 2)}\n`)
  for (const { target, talent } of hits) {
    if (dump.nodes[target.id]) continue
    const name = `vip-${target.id.replace(":", "-")}.webp`
    const tmp = `${TMP}${name}.src`
    try {
      const res = await get(talent.photo)
      if (!res.headers.get("content-type")?.startsWith("image/"))
        throw new Error("画像ではない")
      writeFileSync(tmp, new Uint8Array(await res.arrayBuffer()))
      await toWebp(tmp, `${PHOTOS}${name}`)
    } catch (e) {
      console.warn(`取得失敗 ${target.name}: ${(e as Error).message}`)
      continue
    } finally {
      rmSync(tmp, { force: true })
    }
    dump.nodes[target.id] = {
      photo: `/images/photos/${name}`,
      page: vipPage(talent.id),
    }
    dump.fetched_at = new Date().toLocaleDateString("sv-SE", {
      timeZone: "Asia/Tokyo",
    })
    if (++added % 25 === 0) save()
    console.log(`${target.id} ${target.name} <- ${talent.id} ${talent.genre}`)
  }
  save()
  console.log(`写真を足したのは${added}件`)
}

const [command, ...args] = process.argv.slice(2)
const minutes = Number(args[args.indexOf("--minutes") + 1])
if (command === "list") await collectList(minutes || Infinity)
else if (command === "photos") await collectPhotos()
else console.log("使い方: collect-vip-photos.ts list [--minutes 分] | photos")
