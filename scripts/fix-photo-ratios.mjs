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
//   node scripts/fix-photo-ratios.mjs --from-estimate  吉本の写真を、透かしから推定した比率（estimate）で作り直す
//                                                      （推定は python3 scripts/estimate-yoshimoto-ratios.py）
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
import { Buffer } from "node:buffer"
import { fileURLToPath } from "node:url"
import { execFile, execFileSync } from "node:child_process"
import { promisify } from "node:util"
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

const execFileAsync = promisify(execFile)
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

// Wayback Machine はアクセスが続くと 429 を返し、しばらくその IP を受け付けなくなる。
// 間隔を空けて取り、429 が続くときは中断する（未確認のまま残し、時間を置いて再実行する）
const WAYBACK_INTERVAL_MS = 5000
const RATE_LIMIT_MAX_WAIT_MS = 15 * 60 * 1000
class RateLimited extends Error {}
let lastWayback = 0

// 画像を取得する。失敗したときは理由（HTTP ステータス・Content-Type・通信エラー）を返す
const fetchImage = async (url) => {
  const wayback = url.startsWith("https://web.archive.org/")
  let reason = "不明"
  let waited = 0
  for (let i = 0; i < 6; i++) {
    if (wayback) {
      const gap = lastWayback + WAYBACK_INTERVAL_MS - Date.now()
      if (gap > 0) await sleep(gap)
      lastWayback = Date.now()
    }
    try {
      const res = await fetch(url, {
        headers: { "User-Agent": UA },
        signal: AbortSignal.timeout(60000),
      })
      if (res.status === 429 || res.status === 503) {
        reason = `HTTP ${res.status}`
        await res.body?.cancel()
        // Retry-After があれば従い、なければ 1, 2, 4, 8 分と延ばす
        const after = Number(res.headers.get("retry-after"))
        const wait = after > 0 ? after * 1000 : 60000 * 2 ** i
        if (waited + wait > RATE_LIMIT_MAX_WAIT_MS) {
          if (wayback) throw new RateLimited(reason)
          break
        }
        console.log(`    ${reason}: ${Math.round(wait / 1000)}秒待って再試行`)
        await sleep(wait)
        waited += wait
        continue
      }
      const type = res.headers.get("content-type") ?? ""
      if (!res.ok || !type.startsWith("image/")) {
        await res.body?.cancel()
        return { reason: `HTTP ${res.status} ${type}`.trim() }
      }
      return { buf: Buffer.from(await res.arrayBuffer()) }
    } catch (e) {
      if (e instanceof RateLimited) throw e
      reason = e.cause?.code ?? e.name ?? e.message
      await sleep(5000)
    }
  }
  return { reason }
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

// Wayback Machine にある一番新しい版の画像そのもの（id_ で枠なし。「2」は最新の版に転送される）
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
  if (!url) {
    entry.reason = "元画像のURLが見つからない"
    return "unavailable"
  }
  let { buf, reason } = await fetchImage(url)
  if (!buf) {
    await sleep(WAIT_MS)
    const archived = await fetchImage(waybackUrl(url))
    buf = archived.buf
    reason = `元URL: ${reason} / Wayback: ${archived.reason}`
  }
  await sleep(WAIT_MS)
  if (!buf) {
    entry.reason = reason
    return "unavailable"
  }
  const size = imageSize(buf)
  if (!size) {
    entry.reason = "画像の大きさを読めない"
    return "unavailable"
  }
  delete entry.reason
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
    try {
      entry.status = await check(entry, talents)
    } catch (e) {
      if (!(e instanceof RateLimited)) throw e
      saveList(list)
      console.log(
        `Wayback Machine のレート制限（${e.message}）が続くので中断します。` +
          `しばらく（1時間ほど）置いてから再実行してください。確認済み ${i}件は保存しました`
      )
      return
    }
    stats[entry.status]++
    const mark = { square: "=", fixed: "✓", unavailable: "-" }[entry.status]
    console.log(
      `  ${mark} ${entry.name} ${entry.original ?? ""} ${entry.status}` +
        (entry.reason ? `（${entry.reason}）` : "")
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

// 元画像が取れない吉本の写真を、透かしから推定した比率に縮め直す（引き伸ばしを戻す）。
// 元画像から作り直すより画質は落ちるが、比率は正しくなる
const ESTIMATE_SIZES = {
  "2:3": [267, 400],
  "3:4": [300, 400],
  "4:3": [400, 300],
}
const fromEstimate = async ({ limit }) => {
  const list = JSON.parse(readFileSync(LIST, "utf8"))
  const todo = list
    .filter((e) => e.status === "unchecked" || e.status === "unavailable")
    .filter((e) => ESTIMATE_SIZES[e.estimate?.ratio])
    .slice(0, limit)
  console.log(`推定した比率で作り直す写真: ${todo.length}件`)
  mkdirSync(TMP_DIR, { recursive: true })
  let fixed = 0
  for (const entry of todo) {
    const path = `${ROOT}public${entry.photo}`
    const size = imageSize(readFileSync(path))
    // すでに作り直したもの（400x400 でなくなったもの）は触らない
    if (size?.width !== MAX_DIM || size?.height !== MAX_DIM) continue
    const [w, h] = ESTIMATE_SIZES[entry.estimate.ratio]
    const tmp = `${TMP_DIR}estimate.webp`
    await execFileAsync("cwebp", [
      "-quiet",
      "-q",
      "90",
      "-resize",
      String(w),
      String(h),
      path,
      "-o",
      tmp,
    ])
    writeFileSync(path, readFileSync(tmp))
    entry.status = "fixed"
    entry.original = `${entry.estimate.ratio}（透かしから推定）`
    delete entry.reason
    fixed++
  }
  saveList(list)
  rmSync(TMP_DIR, { recursive: true, force: true })
  console.log(`完了: 作り直し ${fixed}件`)
}

const args = process.argv.slice(2)
const limitArg = args.find((a) => a.startsWith("--limit="))
if (args.includes("--list")) buildList()
else if (args.includes("--from-estimate"))
  await fromEstimate({
    limit: limitArg ? Number(limitArg.split("=")[1]) : undefined,
  })
else {
  await run({
    only: args.find((a) => a.startsWith("--only="))?.split("=")[1],
    limit: limitArg ? Number(limitArg.split("=")[1]) : undefined,
  })
}
