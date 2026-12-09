// 縦横比が崩れている可能性のある写真をリストにし、元画像を取り直して比率を保ったまま作り直す。
//
// 以前の WebP 変換（download-and-compress-photos.mjs / localize-photos.mjs）は、元画像の比率に関係なく
// 400x400 に引き伸ばしていた。元画像が正方形でなければ写真が歪んでいる。保存済みの WebP からは
// 元の比率が分からないので、元画像を取り直して比率を確かめる。
//
//   node scripts/fix-photo-ratios.mjs --list           リスト data/photo-ratio-check.json を作り直す
//   node scripts/fix-photo-ratios.mjs                  リストの未確認・取得失敗分を確認し、歪んでいれば作り直す
//   node scripts/fix-photo-ratios.mjs --only=yoshimoto 吉本だけ（--only=agencies で他事務所だけ）
//   node scripts/fix-photo-ratios.mjs --limit=50       50件だけ
//
// リストの対象: 400x400 の WebP のうち、元画像が正方形と分かっているもの（X・YouTube のアイコン）を除いたもの。
// 元画像のURL:
//   - photo を外部URLからローカルに書き換えた記録が git 履歴にあればそのURL（吉本・X・Wikimedia）
//   - なければ事務所の公式プロフィールから取り直す（collect-agency-photos.mjs の抽出処理を使う）
//   - 吉本の元URLは今は切れているので Wayback Machine のアーカイブから取る
//
// status: unchecked 未確認 / square 元画像も正方形で直す必要なし / fixed 作り直した / unavailable 元画像が取れない
// 何度でも再実行でき、square・fixed になったものは飛ばす。
import {
  existsSync,
  readFileSync,
  writeFileSync,
  mkdirSync,
  rmSync,
} from "node:fs"
import { fileURLToPath } from "node:url"
import { execFileSync } from "node:child_process"
import { imageSize, toWebp } from "./to-webp.mjs"
import {
  key as nameKey,
  get as getHtml,
  detailExtractors,
  listExtractors,
  LIST_URLS,
} from "./collect-agency-photos.mjs"

const ROOT = fileURLToPath(new URL("../", import.meta.url))
const LIST = `${ROOT}data/photo-ratio-check.json`
const TMP_DIR = `${ROOT}tmp/photos/`
const SOURCES = {
  agencies: "data/agencies.json",
  yoshimoto: "data/yoshimoto.json",
}
const UA = "geinin-db photo downloader (1 req/s)"
const WAIT_MS = 1000
const MAX_DIM = 400
const WEBP_QUALITY = 80
// 縦横比の差がこれ以下なら正方形とみなす
const SQUARE_TOLERANCE = 0.03
// 元画像が正方形と分かっている取得元
const SQUARE_SOURCES = [/^https:\/\/pbs\.twimg\.com\/profile_images\//]
// 比率の問題がないと分かっている写真を足したコミット（recover-yoshimoto-photos.mjs）
//   9d4f002: YouTube のアイコン（正方形）/ 0228265・949ddf6: 劇場サイトの写真（比率を保って変換済み）
const SAFE_COMMITS = ["9d4f002", "0228265", "949ddf6"]

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const git = (...args) =>
  execFileSync("git", args, { cwd: ROOT, maxBuffer: 1 << 28 }).toString()
const talentKey = (source, t) =>
  source === "yoshimoto" ? String(t.id) : `${t.agency} ${t.url}`

// ---- リスト作成 ----

// git 履歴をたどり、photo が「外部URL → ローカルパス」に変わった記録から元URLを集める
const sourcesFromHistory = () => {
  const found = new Map() // local path -> url
  for (const [source, file] of Object.entries(SOURCES)) {
    const revs = git("rev-list", "--reverse", "HEAD", "--", file)
      .trim()
      .split("\n")
    const lastHttp = new Map()
    for (const rev of revs) {
      let talents
      try {
        talents = JSON.parse(git("show", `${rev}:${file}`)).talents ?? []
      } catch {
        continue
      }
      for (const t of talents) {
        if (typeof t.photo !== "string") continue
        const k = talentKey(source, t)
        if (t.photo.startsWith("http")) lastHttp.set(k, t.photo)
        else if (lastHttp.has(k) && !found.has(t.photo))
          found.set(t.photo, lastHttp.get(k))
      }
    }
  }
  return found
}

const addedIn = (commit) =>
  new Set(
    git("show", "--name-only", "--diff-filter=A", "--format=", commit)
      .trim()
      .split("\n")
      .map((f) => f.replace(/^"|"$/g, "").replace(/^public/, ""))
  )

const buildList = () => {
  const history = sourcesFromHistory()
  const safeFiles = new Set(SAFE_COMMITS.flatMap((c) => [...addedIn(c)]))
  const old = existsSync(LIST) ? JSON.parse(readFileSync(LIST, "utf8")) : []
  const oldByPhoto = new Map(old.map((e) => [e.photo, e]))
  const list = []
  const skipped = { notSquare: 0, safe: 0 }
  for (const [source, file] of Object.entries(SOURCES)) {
    for (const t of JSON.parse(readFileSync(`${ROOT}${file}`, "utf8"))
      .talents) {
      if (typeof t.photo !== "string" || !t.photo.startsWith("/images/photos/"))
        continue
      const path = `${ROOT}public${t.photo}`
      if (!existsSync(path)) continue
      const size = imageSize(readFileSync(path))
      if (!size || size.width !== MAX_DIM || size.height !== MAX_DIM) {
        skipped.notSquare++
        continue
      }
      const url = history.get(t.photo) ?? null
      if (
        safeFiles.has(t.photo) ||
        (url && SQUARE_SOURCES.some((re) => re.test(url)))
      ) {
        skipped.safe++
        continue
      }
      const prev = oldByPhoto.get(t.photo)
      list.push({
        photo: t.photo,
        source,
        key: talentKey(source, t),
        name: t.name,
        url: prev?.url ?? url,
        status: prev?.status ?? "unchecked",
        ...(prev?.original && { original: prev.original }),
      })
    }
  }
  saveList(list)
  const count = (s) => list.filter((e) => e.source === s).length
  console.log(
    `リスト ${list.length}件（吉本 ${count("yoshimoto")}件 / 他事務所 ${count("agencies")}件）` +
      ` / 対象外: 正方形でない ${skipped.notSquare}件・比率に問題なし ${skipped.safe}件`
  )
}

const saveList = (list) =>
  writeFileSync(LIST, JSON.stringify(list, null, 2) + "\n")

// ---- 確認と作り直し ----

const fetchImage = async (url) => {
  for (let i = 0; i < 4; i++) {
    try {
      const res = await fetch(url, {
        headers: { "User-Agent": UA },
        signal: AbortSignal.timeout(30000),
      })
      if (res.status === 429 || res.status === 503) {
        await sleep(30000 * (i + 1))
        continue
      }
      if (!res.ok) return null
      if (!(res.headers.get("content-type") ?? "").startsWith("image/"))
        return null
      return Buffer.from(await res.arrayBuffer())
    } catch {
      await sleep(5000)
    }
  }
  return null
}

// 事務所の公式プロフィールから今の写真URLを引く。一覧ページは事務所ごとに1回だけ取る
const listCache = new Map()
const agencyPhotoUrl = async (talent) => {
  const ag = talent.agency
  if (listExtractors[ag]) {
    if (!listCache.has(ag)) {
      const html = await getHtml(LIST_URLS[ag])
      await sleep(WAIT_MS)
      listCache.set(
        ag,
        html ? listExtractors[ag](html, LIST_URLS[ag]) : new Map()
      )
    }
    const map = listCache.get(ag)
    return (
      (ag === "shochiku"
        ? map.get(nameKey(talent.name))
        : map.get(talent.url)) ?? null
    )
  }
  if (detailExtractors[ag]) {
    const html = await getHtml(talent.url)
    await sleep(WAIT_MS)
    return html ? detailExtractors[ag](html, talent.url) : null
  }
  return null
}

const waybackUrl = (url) => `https://web.archive.org/web/2id_/${url}`

// 保存名は「<事務所id>-<元のファイル名>.webp」。元のファイル名を取り出す
const originalSlug = (entry) => {
  const talent = entry.key.split(" ")[0]
  const name = entry.photo
    .replace(/^\/images\/photos\//, "")
    .replace(/\.webp$/, "")
  return name.startsWith(`${talent}-`) ? name.slice(talent.length + 1) : null
}

// WordPress の縮小版はファイル名の末尾に「-幅x高」が付く。そこから元画像の比率が分かる
const sizeFromName = (entry) => {
  const m = entry.photo.match(/-(\d+)x(\d+)\.webp$/)
  return m ? { width: Number(m[1]), height: Number(m[2]) } : null
}

// 抽出処理がサイトの変更で使えないとき: プロフィールページと一覧ページから、同じファイル名の画像を探す
const findBySlug = async (talent, slug) => {
  if (!slug) return null
  const pages = [talent.url, LIST_URLS[talent.agency]].filter(Boolean)
  for (const page of pages) {
    const html = await getHtml(page)
    await sleep(WAIT_MS)
    if (!html) continue
    for (const m of html.matchAll(/(?:src|srcset|href)="([^"]+)"/g)) {
      for (const part of m[1].split(",")) {
        const u = part.trim().split(/\s+/)[0]
        const base = decodeURIComponent(u.split("?")[0].split("/").pop() ?? "")
        if (base.replace(/\.(jpe?g|png|webp|gif)$/i, "") === slug)
          return new URL(u, page).href
      }
    }
  }
  return null
}

const check = async (entry, talents) => {
  const named = sizeFromName(entry)
  if (named && named.width === named.height) {
    entry.original = `${named.width}x${named.height}`
    return "square"
  }
  let url = entry.url
  if (!url && entry.source === "agencies") {
    const talent = talents.get(entry.key)
    url =
      (await findBySlug(talent, originalSlug(entry))) ??
      (await agencyPhotoUrl(talent))
    if (url) entry.url = url
  }
  if (!url) return "unavailable"
  let buf = await fetchImage(url)
  if (!buf) {
    await sleep(WAIT_MS)
    buf = await fetchImage(waybackUrl(url))
  }
  await sleep(WAIT_MS)
  const size = buf && imageSize(buf)
  if (!size) return "unavailable"
  entry.original = `${size.width}x${size.height}`
  if (Math.abs(size.width / size.height - 1) <= SQUARE_TOLERANCE)
    return "square"
  const tmp = `${TMP_DIR}ratio.src`
  writeFileSync(tmp, buf)
  try {
    await toWebp(tmp, `${ROOT}public${entry.photo}`, {
      maxDim: MAX_DIM,
      quality: WEBP_QUALITY,
    })
    return "fixed"
  } catch (e) {
    console.warn(`  cwebp 失敗 ${entry.photo}: ${e.message}`)
    return "unavailable"
  } finally {
    rmSync(tmp, { force: true })
  }
}

const run = async ({ only, limit }) => {
  if (!existsSync(LIST)) buildList()
  const list = JSON.parse(readFileSync(LIST, "utf8"))
  const talents = new Map()
  for (const [source, file] of Object.entries(SOURCES))
    for (const t of JSON.parse(readFileSync(`${ROOT}${file}`, "utf8")).talents)
      talents.set(talentKey(source, t), t)
  const todo = list
    .filter((e) => e.status === "unchecked" || e.status === "unavailable")
    .filter((e) => !only || e.source === only)
    .slice(0, limit)
  console.log(`確認する写真: ${todo.length}件`)
  mkdirSync(TMP_DIR, { recursive: true })
  const stats = { square: 0, fixed: 0, unavailable: 0 }
  for (const [i, entry] of todo.entries()) {
    entry.status = await check(entry, talents)
    stats[entry.status]++
    const mark = { square: "=", fixed: "✓", unavailable: "-" }[entry.status]
    console.log(
      `  ${mark} ${entry.name} ${entry.original ?? ""} ${entry.status}`
    )
    if ((i + 1) % 25 === 0) {
      saveList(list)
      console.log(
        `[${i + 1}/${todo.length}] 作り直し ${stats.fixed} / 正方形 ${stats.square} / 取得失敗 ${stats.unavailable}`
      )
    }
  }
  saveList(list)
  rmSync(TMP_DIR, { recursive: true, force: true })
  console.log(
    `完了: 作り直し ${stats.fixed}件 / 正方形 ${stats.square}件 / 取得失敗 ${stats.unavailable}件`
  )
}

const args = process.argv.slice(2)
if (args.includes("--list")) buildList()
else {
  const limitArg = args.find((a) => a.startsWith("--limit="))
  await run({
    only: args.find((a) => a.startsWith("--only="))?.split("=")[1],
    limit: limitArg ? Number(limitArg.split("=")[1]) : undefined,
  })
}
