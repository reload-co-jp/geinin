// 吉本興業 公式プロフィール（2026年12月リニューアル後の profile.yoshimoto.co.jp/talent/<id>）から
// 宣材写真と詳細プロフィールを取得し、data/yoshimoto.json と public/images/photos/yoshimoto-<id>.webp に保存する。
//
// 取得する項目（基本プロフィール欄の事実項目のみ。経歴・代表作などの文章は転載しない）:
//   生年月日・身長/体重・血液型・出身地・趣味・特技・出身/入社/入門・関連リンク（SNS 等）・所属グループ・宣材写真
//
// 既存データとの統合:
//   - name / kana / categories / groups / birth / origin は既存の値が空のときだけ補う（表記ゆれで名寄せが崩れないように）
//   - 詳細項目は talent.profile にまとめて上書きする
//   - 写真は公式の宣材写真に差し替える（長辺 400px の WebP）。元画像の URL は profile.photo_src に残し、
//     次回以降は URL が変わったときだけ取り直す
//   - サイトマップから消えたタレントの既存データは消さない
//
//   node scripts/collect-yoshimoto-profiles.mjs              未取得分を取得
//   node scripts/collect-yoshimoto-profiles.mjs --all        全件を取り直す
//   node scripts/collect-yoshimoto-profiles.mjs --limit=20   先頭20件だけ
//   node scripts/collect-yoshimoto-profiles.mjs --id=26,15206 指定した id だけ
//
// 1秒1リクエスト（ページと画像は別ホストなので、それぞれ1件ずつ取ってから1秒待つ）。途中終了しても再実行で続きから取得する。
// 要 cwebp（apt install webp / brew install webp）。
import {
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { Buffer } from "node:buffer"
import { fileURLToPath } from "node:url"
import { toWebp } from "./to-webp.mjs"

const BASE = "https://profile.yoshimoto.co.jp"
const OUT = fileURLToPath(new URL("../data/yoshimoto.json", import.meta.url))
const PUBLIC_DIR = fileURLToPath(
  new URL("../public/images/photos/", import.meta.url)
)
const TMP_DIR = fileURLToPath(new URL("../tmp/photos/", import.meta.url))
const WAIT_MS = 1000
const UA = "geinin-db profile collector (fact extraction, 1 req/s)"

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const today = () =>
  new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Tokyo" })

const decode = (s) =>
  s
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#0?38;/g, "&")
    .replace(/&#0?39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim()

const date = (s) => {
  const m = s?.match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/)
  return m ? `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}` : null
}

// 「釣り/フィギュア収集/ゴルフ」→ 配列。区切りは / ・ 、 のいずれか
const list = (s) =>
  s
    ? s
        .split(/\s*[/／、]\s*/)
        .map((x) => x.trim())
        .filter(Boolean)
    : []

const num = (s) => {
  const m = s?.normalize("NFKC").match(/\d+(?:\.\d+)?/)
  return m ? Number(m[0]) : null
}

// 「175 / 70」「175cm/70kg」→ { height, weight }。片方だけのこともある
const heightWeight = (s) => {
  if (!s) return { height: null, weight: null }
  const [h, w] = s.normalize("NFKC").split("/")
  return { height: num(h), weight: num(w) }
}

const SNS = [
  ["x", /^https?:\/\/(www\.)?(x|twitter)\.com\//],
  ["instagram", /^https?:\/\/(www\.)?instagram\.com\//],
  ["youtube", /^https?:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\//],
  ["tiktok", /^https?:\/\/(www\.)?tiktok\.com\//],
  ["threads", /^https?:\/\/(www\.)?threads\.(net|com)\//],
  ["facebook", /^https?:\/\/(www\.)?facebook\.com\//],
  ["note", /^https?:\/\/note\.com\//],
  ["line", /^https?:\/\/(store\.)?line\.me\//],
]

const KNOWN = new Set([
  "生年月日",
  "身長/体重",
  "身長",
  "体重",
  "血液型",
  "出身地",
  "趣味",
  "特技",
  "出身/入社/入門",
])

// <dl> の dt/dd を { 項目名: 値 } にする。グループページのメンバー欄は値の頭に「：」が付く
const dlFields = (dl) => {
  const fields = {}
  for (const m of dl.matchAll(
    /<dt[^>]*>([\s\S]*?)<\/dt>\s*<dd[^>]*>([\s\S]*?)<\/dd>/g
  ))
    fields[decode(m[1])] = decode(m[2]).replace(/^：\s*/, "") || null
  return fields
}

// 項目名ごとの値を保存用の形にする
const details = (fields) => {
  const hw = heightWeight(fields["身長/体重"])
  const height = hw.height ?? num(fields["身長"])
  const weight = hw.weight ?? num(fields["体重"])
  const extra = Object.fromEntries(
    Object.entries(fields).filter(([k]) => !KNOWN.has(k))
  )
  return {
    birth: date(fields["生年月日"]),
    origin: fields["出身/入社/入門"] ?? null,
    height,
    weight,
    blood: fields["血液型"]?.replace(/型$/, "") || null,
    birthplace: fields["出身地"] ?? null,
    hobbies: list(fields["趣味"]),
    skills: list(fields["特技"]),
    ...(Object.keys(extra).length ? { extra } : {}),
  }
}

export const parse = (id, html) => {
  const body = (html.split(/<body[^>]*>/)[1] ?? "").replace(
    /<script[\s\S]*?<\/script>/g,
    ""
  )
  const h1 = body.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)
  if (!h1) return null
  const name = decode(h1[1])
  if (!name) return null
  const at = body.indexOf(h1[0])
  // 見出しを含む section（名前・読み・カテゴリ・基本プロフィール）
  const end = body.indexOf("</section>", at)
  const header = body.slice(at, end)
  // 宣材写真は見出しより前（同じ section の先頭）にある
  const hero = body.slice(Math.max(0, body.lastIndexOf("<section", at)), end)
  // 見出し直前の所属グループへのリンク（個人ページのみ）
  const groups = [
    ...body
      .slice(Math.max(0, at - 600), at)
      .matchAll(/href="\/talent\/(\d+)"/g),
  ]
    .map((m) => Number(m[1]))
    .filter((g) => g !== id)
  // 「はらにしたかゆき · HARANISHI TAKAYUKI」
  const reading = header.match(/<\/h1>\s*<p[^>]*>([\s\S]*?)<\/p>/)
  const [kana, romaji] = reading
    ? decode(reading[1]).split(/\s*·\s*/)
    : [null, null]
  const categories = [
    ...header.matchAll(/<span[^>]*rounded-full[^>]*>([\s\S]*?)<\/span>/g),
  ]
    .map((m) => decode(m[1]))
    .filter(Boolean)
  const dl = header.match(/<dl[\s>][\s\S]*?<\/dl>/)?.[0]
  const own = dl ? details(dlFields(dl)) : null
  // グループページのメンバー欄
  const membersSec =
    body.match(
      /<section[^>]*aria-labelledby="members-heading"[\s\S]*?<\/section>/
    )?.[0] ?? ""
  const members = [...membersSec.matchAll(/<li>([\s\S]*?)<\/li>/g)].map(
    ([, li]) => {
      const ps = [...li.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)].map((m) =>
        decode(m[1])
      )
      const mdl = li.match(/<dl[\s>][\s\S]*?<\/dl>/)?.[0]
      return {
        id: Number(li.match(/href="\/talent\/(\d+)"/)?.[1]) || null,
        name: ps[0] ?? "",
        kana: ps[1] || null,
        photo_src:
          li.match(
            /src="(https:\/\/profile-asset\.yoshimoto\.co\.jp\/[^"]+)"/
          )?.[1] ?? null,
        ...(mdl ? details(dlFields(mdl)) : {}),
      }
    }
  )
  // 関連リンク（SNS・公式サイトなど）
  const nav =
    body.match(/<nav aria-label="関連リンク"[\s\S]*?<\/nav>/)?.[0] ?? ""
  const links = [
    ...new Set(
      [...nav.matchAll(/href="(https?:\/\/[^"]+)"/g)].map((m) =>
        m[1].replace(/&amp;/g, "&")
      )
    ),
  ].map((url) => ({
    type: SNS.find(([, re]) => re.test(url))?.[0] ?? "web",
    url,
  }))
  // 宣材写真。og:image が1枚目
  const photos = [
    ...new Set(
      [
        ...hero.matchAll(
          /src="(https:\/\/profile-asset\.yoshimoto\.co\.jp\/assets\/profileImage\/[^"]+)"/g
        ),
      ].map((m) => m[1])
    ),
  ]
  const og = html.match(
    /<meta property="og:image" content="(https:\/\/profile-asset\.yoshimoto\.co\.jp\/[^"]+)"/
  )?.[1]
  const { birth = null, origin = null, ...rest } = own ?? {}
  return {
    id,
    name,
    kana: kana || null,
    categories,
    groups,
    members: members.map(({ id, name, kana }) => ({
      id,
      name,
      kana,
      position: null,
    })),
    birth,
    origin,
    profile: {
      romaji: romaji || null,
      ...(own ? rest : {}),
      ...(members.length ? { members } : {}),
      links,
      photo_src: og ?? photos[0] ?? null,
      photo_count: Math.max(photos.length, og ? 1 : 0),
    },
  }
}

const fetchRetry = async (url) => {
  for (let i = 0; ; i++) {
    try {
      const res = await fetch(url, {
        headers: { "User-Agent": UA },
        signal: AbortSignal.timeout(30000),
      })
      if (res.ok || res.status === 404 || i >= 2) return res
      throw new Error(`HTTP ${res.status}`)
    } catch (e) {
      if (i >= 2) throw e
      await sleep(5000 * (i + 1))
    }
  }
}

const savePhoto = async (id, src) => {
  const res = await fetchRetry(src)
  if (!res.ok) throw new Error(`photo HTTP ${res.status}`)
  const buf = Buffer.from(await res.arrayBuffer())
  mkdirSync(TMP_DIR, { recursive: true })
  mkdirSync(PUBLIC_DIR, { recursive: true })
  const tmp = `${TMP_DIR}yoshimoto-${id}.src`
  writeFileSync(tmp, buf)
  try {
    await toWebp(tmp, `${PUBLIC_DIR}yoshimoto-${id}.webp`, {
      maxDim: 400,
      quality: 80,
    })
  } finally {
    rmSync(tmp, { force: true })
  }
  return `/images/photos/yoshimoto-${id}.webp`
}

const blank = (v) => v == null || (Array.isArray(v) && v.length === 0)

const merge = (old, t) => {
  if (!old)
    return {
      id: t.id,
      name: t.name,
      kana: t.kana,
      categories: t.categories,
      formed: null,
      groups: t.groups,
      members: t.members,
      birth: t.birth,
      origin: t.origin,
      photo: null,
      profile: t.profile,
    }
  const out = { ...old }
  for (const k of [
    "name",
    "kana",
    "categories",
    "groups",
    "members",
    "birth",
    "origin",
  ])
    if (blank(out[k]) && !blank(t[k])) out[k] = t[k]
  out.profile = t.profile
  return out
}

const main = async () => {
  const args = process.argv.slice(2)
  const all = args.includes("--all")
  const limit =
    Number(args.find((a) => a.startsWith("--limit="))?.slice(8)) || Infinity
  const only = args
    .find((a) => a.startsWith("--id="))
    ?.slice(5)
    .split(",")
    .map(Number)

  const dump = existsSync(OUT)
    ? JSON.parse(readFileSync(OUT, "utf8"))
    : { source: `${BASE}/`, talents: [] }
  const data = new Map(dump.talents.map((t) => [t.id, t]))

  const sitemap = await (await fetchRetry(`${BASE}/sitemap.xml`)).text()
  const ids = [
    ...new Set(
      [...sitemap.matchAll(/\/talent\/(\d+)<\/loc>/g)].map((m) => Number(m[1]))
    ),
  ]
  const todo = (only ?? ids)
    .filter((id) => only || all || !data.get(id)?.profile)
    .slice(0, limit)

  const save = () =>
    writeFileSync(
      OUT,
      JSON.stringify({
        ...dump,
        source: `${BASE}/`,
        fetched_at: today(),
        talents: [...data.values()].sort((a, b) => a.id - b.id),
      })
    )

  console.log(`sitemap ${ids.length}件 / 取得対象 ${todo.length}件`)
  const stats = { ok: 0, photo: 0, failed: 0 }
  for (const [i, id] of todo.entries()) {
    try {
      const res = await fetchRetry(`${BASE}/talent/${id}`)
      const t = res.ok ? parse(id, await res.text()) : null
      if (!t) {
        console.warn(`id=${id} 取得できず (HTTP ${res.status})`)
        stats.failed++
      } else {
        const old = data.get(id)
        const next = merge(old, t)
        next.profile.fetched_at = today()
        const src = t.profile.photo_src
        const file = `${PUBLIC_DIR}yoshimoto-${id}.webp`
        const same =
          old?.profile?.photo_src === src &&
          next.photo === `/images/photos/yoshimoto-${id}.webp` &&
          existsSync(file)
        if (src && !same) {
          try {
            next.photo = await savePhoto(id, src)
            stats.photo++
          } catch (e) {
            console.warn(`id=${id} 写真 ${e.message}`)
            next.profile.photo_src = old?.profile?.photo_src ?? null
          }
        }
        data.set(id, next)
        stats.ok++
      }
    } catch (e) {
      console.warn(`id=${id} ${e.message}`)
      stats.failed++
    }
    if (i % 50 === 49) {
      save()
      console.log(`${i + 1}/${todo.length}`, stats)
    }
    await sleep(WAIT_MS)
  }
  save()
  console.log("完了", stats)
}

if (import.meta.url === `file://${process.argv[1]}`) await main()
