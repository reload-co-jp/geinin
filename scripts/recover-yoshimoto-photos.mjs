// 吉本のプロフィール写真がリンク切れ（photo が profile.yoshimoto.co.jp を指したまま）のタレントについて、
// 別の公開元から写真を探して WebP で public/images/photos/yoshimoto-<id>.webp に保存し、photo を書き換える。
// 吉本のプロフィールサイトが停止していて元画像が取れないための代替手段。
//
// 取得元（この順に試す）:
//   1. Wikipedia: 記事名がタレント名と一致し、記事の説明が芸人・タレントのもの。記事の代表画像（Wikimedia Commons）
//   2. YouTube: data/youtube.json でそのタレントのページから張られ、チャンネル名にタレント名を含むチャンネルのアイコン
//
//   node scripts/recover-yoshimoto-photos.mjs                 両方試す
//   node scripts/recover-yoshimoto-photos.mjs --only=wikipedia
//   node scripts/recover-yoshimoto-photos.mjs --only=youtube
//   node scripts/recover-yoshimoto-photos.mjs --limit=20      先頭20件だけ
//
// 取得できなかったものは photo を元URLのまま残す（吉本サイトの再開後に localize-photos.mjs で取り直せるように）。
// 要 cwebp（apt install webp / brew install webp）。
import {
  existsSync,
  readFileSync,
  writeFileSync,
  mkdirSync,
  rmSync,
} from "node:fs"
import { fileURLToPath } from "node:url"
import { execFile } from "node:child_process"
import { promisify } from "node:util"

const DATA = fileURLToPath(new URL("../data/yoshimoto.json", import.meta.url))
const YOUTUBE = fileURLToPath(new URL("../data/youtube.json", import.meta.url))
const PUBLIC_DIR = fileURLToPath(
  new URL("../public/images/photos/", import.meta.url)
)
const TMP_DIR = fileURLToPath(new URL("../tmp/photos/", import.meta.url))
const DEAD_PREFIX = "https://profile.yoshimoto.co.jp/"
const UA = "geinin-db photo collector (1 req/s)"
const WAIT_MS = 1000
const WIKI_BATCH = 50
const WEBP_QUALITY = 80
const MAX_DIM = 400

const execFileAsync = promisify(execFile)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const norm = (s) =>
  s
    .normalize("NFKC")
    .replace(/[\s・.＝=]/g, "")
    .toLowerCase()

const fetchRetry = async (url, accept) => {
  for (let i = 0; i < 4; i++) {
    try {
      const res = await fetch(url, {
        headers: {
          "User-Agent": UA,
          "Accept-Language": "ja",
          ...(accept && { Accept: accept }),
        },
        signal: AbortSignal.timeout(30000),
      })
      // レート制限は待ってからやり直す
      if (res.status === 429 || res.status === 503) {
        await sleep(30000 * (i + 1))
        continue
      }
      return res
    } catch (e) {
      if (i >= 3) {
        console.warn(`  取得失敗 ${url}: ${e.message}`)
        return null
      }
      await sleep(5000)
    }
  }
  return null
}

const downloadWebp = async (url, name) => {
  const res = await fetchRetry(url)
  if (!res?.ok || !(res.headers.get("content-type") ?? "").startsWith("image/"))
    return false
  const tmp = `${TMP_DIR}${name}.src`
  writeFileSync(tmp, Buffer.from(await res.arrayBuffer()))
  try {
    await execFileAsync(
      "cwebp",
      [
        "-quiet",
        "-q",
        String(WEBP_QUALITY),
        "-resize",
        String(MAX_DIM),
        String(MAX_DIM),
        tmp,
        "-o",
        `${PUBLIC_DIR}${name}`,
      ],
      { timeout: 30000 }
    )
    return true
  } catch (e) {
    console.warn(`  cwebp 失敗 ${name}: ${e.message}`)
    return false
  } finally {
    rmSync(tmp, { force: true })
  }
}

// ---- 1. Wikipedia ----

// 記事の説明（Wikidata の短い説明）が芸人・タレントのものか
const isEntertainer = (desc) =>
  /お笑い|芸人|漫才|コント|コメディアン|タレント|放送作家|落語家|喜劇/.test(
    desc ?? ""
  )

// タレント名ごとに、記事の代表画像URL（なければ null）を引く
const wikipediaImages = async (names) => {
  const found = new Map()
  for (let i = 0; i < names.length; i += WIKI_BATCH) {
    const batch = names.slice(i, i + WIKI_BATCH)
    const url =
      "https://ja.wikipedia.org/w/api.php?" +
      new URLSearchParams({
        action: "query",
        prop: "pageimages|description|pageprops",
        piprop: "thumbnail",
        pithumbsize: String(MAX_DIM),
        ppprop: "disambiguation",
        redirects: "1",
        format: "json",
        formatversion: "2",
        titles: batch.join("|"),
      })
    const res = await fetchRetry(url, "application/json")
    const json = res?.ok ? await res.json().catch(() => null) : null
    if (!json?.query) {
      console.warn(`  Wikipedia 検索失敗（${i}〜）`)
      continue
    }
    // 正規化・転送で記事名が変わった分を元の名前に戻す
    const back = new Map()
    for (const { from, to } of [
      ...(json.query.normalized ?? []),
      ...(json.query.redirects ?? []),
    ])
      back.set(to, back.get(from) ?? from)
    for (const page of json.query.pages ?? []) {
      if (page.missing || page.pageprops?.disambiguation !== undefined) continue
      if (!page.thumbnail || !isEntertainer(page.description)) continue
      found.set(back.get(page.title) ?? page.title, {
        image: page.thumbnail.source,
        title: page.title,
      })
    }
    console.log(
      `  Wikipedia ${Math.min(i + WIKI_BATCH, names.length)}/${names.length} 件確認 / 画像あり ${found.size}件`
    )
    await sleep(WAIT_MS * 2)
  }
  return found
}

// ---- 2. YouTube ----

// チャンネル名にタレント名を含むチャンネルを、そのタレントのページから張られたものの中から選ぶ。
// 同じチャンネルに複数のタレント名が当てはまるときは、名前の長い（より具体的な）方に割り当てる。
// 2文字以下の名前（「伊藤」など）は別人のチャンネルに当たりやすいので使わない
// 名前の照合では見分けられない、メンバー個人のチャンネル
const SKIP_CHANNELS = new Set([
  "https://www.youtube.com/channel/UC0GdXyZzSDCInWBhBwVpn_A", // ロングコートダディ兎（和尚）個人
])
const youtubeChannels = (targets) => {
  const yt = JSON.parse(readFileSync(YOUTUBE, "utf8"))
  // メンバー名の一部（2文字）がチャンネル名にあれば、コンビ名入りでもメンバー個人のチャンネル
  // （例: 「ロバート山本ひろしチャンネル」「天津木村のてんきむちゃんねる」）
  const isMemberChannel = (t, title) =>
    t.members.some((m) => {
      const name = norm(m.name)
      for (let i = 0; i + 2 <= name.length; i++)
        if (title.includes(name.slice(i, i + 2))) return true
      return false
    })
  const claims = new Map() // channel url -> { talent, len }
  for (const t of targets) {
    const n = norm(t.name)
    if (n.length <= 2) continue
    for (const link of yt.pages[`yoshimoto:${t.id}`] ?? []) {
      const ch = yt.channels[link]
      if (!ch?.title || SKIP_CHANNELS.has(ch.url)) continue
      const title = norm(ch.title)
      if (!title.includes(n) || isMemberChannel(t, title.replace(n, "")))
        continue
      const prev = claims.get(ch.url)
      if (!prev || n.length > prev.len)
        claims.set(ch.url, { talent: t, len: n.length })
    }
  }
  const result = new Map()
  for (const [url, { talent }] of claims)
    if (!result.has(talent.id)) result.set(talent.id, url)
  return result
}

// チャンネルページの og:image（チャンネルアイコン）を 400px で
const channelIcon = async (channelUrl) => {
  const res = await fetchRetry(channelUrl)
  if (!res?.ok) return null
  const html = await res.text()
  const m = html.match(/<meta property="og:image" content="([^"]+)"/)
  if (!m || !/yt3\.(googleusercontent|ggpht)\.com/.test(m[1])) return null
  return m[1].replace(/=s\d+-/, `=s${MAX_DIM}-`)
}

// ---- main ----

const main = async () => {
  const args = process.argv.slice(2)
  const only = args.find((a) => a.startsWith("--only="))?.split("=")[1]
  const limitArg = args.find((a) => a.startsWith("--limit="))
  const limit = limitArg ? Number(limitArg.split("=")[1]) : undefined
  mkdirSync(PUBLIC_DIR, { recursive: true })
  mkdirSync(TMP_DIR, { recursive: true })

  let text = readFileSync(DATA, "utf8")
  const data = JSON.parse(text)
  const pending = new Map(
    data.talents
      .filter(
        (t) => typeof t.photo === "string" && t.photo.startsWith(DEAD_PREFIX)
      )
      .slice(0, limit)
      .map((t) => [t.id, t])
  )
  console.log(`リンク切れの写真: ${pending.size}件`)

  // ファイルの整形（prettier）を崩さないよう、photo の値だけを文字列で置き換える
  const save = () => writeFileSync(DATA, text)
  const done = (t, source) => {
    const local = `/images/photos/yoshimoto-${t.id}.webp`
    text = text.replaceAll(
      `"photo": ${JSON.stringify(t.photo)}`,
      `"photo": ${JSON.stringify(local)}`
    )
    pending.delete(t.id)
    console.log(`  ✓ ${t.name} (${source}) -> ${local}`)
  }
  const stats = { wikipedia: 0, youtube: 0 }

  if (!only || only === "wikipedia") {
    console.log("1. Wikipedia")
    const names = [...new Set([...pending.values()].map((t) => t.name))]
    const images = await wikipediaImages(names)
    // 同名タレントがいると取り違えるので、名前が1人にしか当たらないものだけ使う
    const nameCount = new Map()
    for (const t of data.talents)
      nameCount.set(t.name, (nameCount.get(t.name) ?? 0) + 1)
    for (const t of [...pending.values()]) {
      const hit = images.get(t.name)
      if (!hit || nameCount.get(t.name) > 1) continue
      if (await downloadWebp(hit.image, `yoshimoto-${t.id}.webp`)) {
        done(t, `Wikipedia: ${hit.title}`)
        stats.wikipedia++
        if (stats.wikipedia % 25 === 0) save()
      }
      await sleep(WAIT_MS)
    }
    save()
  }

  if (!only || only === "youtube") {
    console.log("2. YouTube")
    const channels = youtubeChannels([...pending.values()])
    console.log(`  候補チャンネル ${channels.size}件`)
    for (const [id, url] of channels) {
      const t = pending.get(id)
      const icon = await channelIcon(url)
      await sleep(WAIT_MS)
      if (icon && (await downloadWebp(icon, `yoshimoto-${t.id}.webp`))) {
        done(t, `YouTube: ${url}`)
        stats.youtube++
        if (stats.youtube % 25 === 0) save()
      }
      await sleep(WAIT_MS)
    }
    save()
  }

  rmSync(TMP_DIR, { recursive: true, force: true })
  console.log(
    `完了: Wikipedia ${stats.wikipedia}件 / YouTube ${stats.youtube}件 / 残り ${pending.size}件`
  )
}

await main()
