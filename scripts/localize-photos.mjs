// 外部URLを直接参照している写真（photo が http で始まるもの）をダウンロードし、
// WebP に変換・圧縮して public/images/photos/ に保存する。photo はローカルパスに書き換える。
// 元URLがリンク切れ（404 やサイト停止）のときは Wayback Machine のアーカイブから取り直す。
//
//   node scripts/localize-photos.mjs                       data/yoshimoto.json と data/agencies.json を処理
//   node scripts/localize-photos.mjs data/yoshimoto.json   指定したファイルだけ処理
//   node scripts/localize-photos.mjs --limit=10            先頭10件だけ処理
//   node scripts/localize-photos.mjs --no-wayback          Wayback Machine を使わない
//   node scripts/localize-photos.mjs --wait=3000           元URLへのリクエスト間隔（ミリ秒、既定 1000）
//   node scripts/localize-photos.mjs --wayback-wait=8000   Wayback へのリクエスト間隔（ミリ秒、既定 5000）
//
// Wayback が 429 を返し続けたら処理を中断する（叩き続けると拒否が長引くため）。時間をあけて再実行すれば続きから取る。
//
// 保存名: 吉本は yoshimoto-<id>.webp、他事務所は <agency>-<元ファイル名>.webp。
// 取得できなかったものは photo を元URLのまま残すので、あとで再実行すれば取り直せる。
// 要 cwebp（apt install webp / brew install webp）と curl（Wayback の取得に使う）。
import {
  existsSync,
  readFileSync,
  writeFileSync,
  mkdirSync,
  rmSync,
} from "node:fs"
import { Buffer } from "node:buffer"
import { execFile } from "node:child_process"
import { promisify } from "node:util"
import { fileURLToPath } from "node:url"
import { toWebp } from "./to-webp.mjs"

const PUBLIC_DIR = fileURLToPath(
  new URL("../public/images/photos/", import.meta.url)
)
const TMP_DIR = fileURLToPath(new URL("../tmp/photos/", import.meta.url))
const DEFAULT_FILES = ["data/yoshimoto.json", "data/agencies.json"]
const WAIT_MS =
  Number(process.argv.find((a) => a.startsWith("--wait="))?.split("=")[1]) ||
  1000
// Wayback Machine へのリクエスト間隔。短いと 429 で IP ごとしばらく拒否される
const WAYBACK_WAIT_MS =
  Number(
    process.argv.find((a) => a.startsWith("--wayback-wait="))?.split("=")[1]
  ) || 5000
const WEBP_QUALITY = 80
const MAX_DIM = 400
const UA = "geinin-db photo downloader (1 req/s)"

mkdirSync(PUBLIC_DIR, { recursive: true })
mkdirSync(TMP_DIR, { recursive: true })

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

// レート制限が解けないときに処理全体を止めるための例外。
// 制限中に叩き続けると拒否される時間が延びるので、残りは次回の実行に回す
class RateLimited extends Error {}

// Retry-After（秒）があればそれに従い、なければ 1分・2分・3分と延ばす
const retryAfterMs = (res, i) => {
  const sec = Number(res.headers.get("retry-after"))
  return sec > 0 ? Math.min(sec, 600) * 1000 : 60000 * (i + 1)
}

const execFileAsync = promisify(execFile)

// Wayback Machine（archive.org）は Node の fetch からのリクエストに 429 を返し続ける
// （同じ環境の curl なら 200 が返る）ので、archive.org だけ curl で取る。
// 戻り値は fetch と同じ Response
let curlSeq = 0
const curlGet = async (url) => {
  const base = `${TMP_DIR}curl-${process.pid}-${curlSeq++}`
  try {
    await execFileAsync("curl", [
      "-sS",
      "-L",
      "--max-time",
      "60",
      "-A",
      UA,
      "-D",
      `${base}.hdr`,
      "-o",
      `${base}.body`,
      url,
    ])
    // 転送があればヘッダが複数並ぶので最後のものを使う
    const blocks = readFileSync(`${base}.hdr`, "latin1")
      .split(/\r?\n\r?\n/)
      .filter((b) => /^HTTP\//.test(b))
    const lines = blocks.at(-1).split(/\r?\n/)
    const status = Number(lines[0].split(" ")[1])
    const headers = new Headers()
    for (const line of lines.slice(1)) {
      const i = line.indexOf(":")
      if (i > 0)
        headers.append(line.slice(0, i).trim(), line.slice(i + 1).trim())
    }
    const body = existsSync(`${base}.body`)
      ? readFileSync(`${base}.body`)
      : null
    return new Response(body, { status, headers })
  } finally {
    rmSync(`${base}.hdr`, { force: true })
    rmSync(`${base}.body`, { force: true })
  }
}

const httpGet = (url) =>
  /(^|\.)archive\.org$/.test(new URL(url).hostname)
    ? curlGet(url)
    : fetch(url, {
        headers: { "User-Agent": UA },
        signal: AbortSignal.timeout(60000),
      })

// 画像を取得する。見つからなければ null（理由をログに出す）。
// 通信エラーは2回まで、レート制限（429/503）は待ってから3回まで再試行
const getImage = async (url, { quiet = false } = {}) => {
  const fail = (why) => {
    if (!quiet) console.warn(`  取得失敗 ${url}: ${why}`)
    return null
  }
  for (let i = 0; ; i++) {
    try {
      const res = await httpGet(url)
      if (res.status === 429 || res.status === 503) {
        if (i >= 3) throw new RateLimited(`${url}: HTTP ${res.status}`)
        console.warn(
          `  HTTP ${res.status}、待ってから再試行 (${new URL(url).host}, Retry-After: ${res.headers.get("retry-after") ?? "なし"})`
        )
        await sleep(retryAfterMs(res, i))
        continue
      }
      if (!res.ok) return fail(`HTTP ${res.status}`)
      // 停止中のサイトは画像URLでも HTML のお知らせページへ転送するので弾く
      const type = res.headers.get("content-type") ?? ""
      if (!type.startsWith("image/")) return fail(`画像でない (${type})`)
      return Buffer.from(await res.arrayBuffer())
    } catch (e) {
      if (e instanceof RateLimited) throw e
      // Wayback は取りすぎると接続ごと拒否するので長めに待つ
      if (i >= 2) return fail(e.cause?.code ?? e.message)
      await sleep(30000 * (i + 1))
    }
  }
}

// Wayback Machine で、画像として正常に保存された版（status 200）の時刻を引く。
// 「web/2id_/」で最新版を取ると、元サイトの停止・リニューアル後に記録された
// 404 やお知らせページの版に当たって取れないため。見つからなければ null
const waybackSnapshot = async (url) => {
  const api = `https://archive.org/wayback/available?url=${encodeURIComponent(url)}`
  for (let i = 0; i < 4; i++) {
    try {
      const res = await httpGet(api)
      if (res.status === 429 || res.status === 503) {
        if (i >= 3) throw new RateLimited(`${api}: HTTP ${res.status}`)
        console.warn(
          `  HTTP ${res.status}、待ってから再試行 (${new URL(api).host}, Retry-After: ${res.headers.get("retry-after") ?? "なし"})`
        )
        await sleep(retryAfterMs(res, i))
        continue
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const snap = (await res.json()).archived_snapshots?.closest
      if (!snap?.available || snap.status !== "200") {
        console.warn(`  Wayback に保存なし ${url}`)
        return null
      }
      return snap.timestamp
    } catch (e) {
      if (e instanceof RateLimited) throw e
      if (i >= 2) {
        console.warn(`  Wayback 検索失敗 ${url}: ${e.cause?.code ?? e.message}`)
        return null
      }
      await sleep(30000 * (i + 1))
    }
  }
  return null
}

// 指定した版の画像そのもの（id_ で枠なし）
const waybackUrl = (url, timestamp) =>
  `https://web.archive.org/web/${timestamp}id_/${url}`

// 停止・リニューアルで旧URLが確実に無いサイト。元URLへの問い合わせを省く
const DEAD_PREFIXES = ["https://profile.yoshimoto.co.jp/assets/data/"]

const slugFromUrl = (url) => {
  const segments = new URL(url).pathname.split("/").filter(Boolean)
  const last = decodeURIComponent(segments.at(-1) ?? "")
  return last.replace(/\.(jpe?g|png|webp|gif|bmp)$/i, "") || null
}

const outNameOf = (t, file) =>
  file.endsWith("yoshimoto.json")
    ? `yoshimoto-${t.id}.webp`
    : `${t.agency}-${slugFromUrl(t.photo)}.webp`

const saveWebp = async (buf, name) => {
  const tmp = `${TMP_DIR}${name}.src`
  writeFileSync(tmp, buf)
  try {
    await toWebp(tmp, `${PUBLIC_DIR}${name}`, {
      maxDim: MAX_DIM,
      quality: WEBP_QUALITY,
    })
    return true
  } catch (e) {
    console.warn(`  cwebp 失敗 ${name}: ${e.message}`)
    return false
  } finally {
    rmSync(tmp, { force: true })
  }
}

const processFile = async (file, { limit, wayback }) => {
  const path = fileURLToPath(new URL(`../${file}`, import.meta.url))
  let text = readFileSync(path, "utf8")
  const raw = JSON.parse(text)
  // ファイルの整形（prettier）を崩さないよう、書き換えた photo の値だけを文字列で置き換える
  const replaced = new Map()
  const save = () => {
    for (const [from, to] of replaced)
      text = text.replaceAll(
        `"photo": ${JSON.stringify(from)}`,
        `"photo": ${JSON.stringify(to)}`
      )
    replaced.clear()
    writeFileSync(path, text)
  }
  const todo = raw.talents
    .filter((t) => typeof t.photo === "string" && t.photo.startsWith("http"))
    .slice(0, limit)
  console.log(`${file}: 外部URLの写真 ${todo.length}件`)

  let saved = 0
  let failed = 0
  let waybackAt = 0
  // 前回の Wayback へのリクエストから WAYBACK_WAIT_MS 空ける
  const waybackPace = async () => {
    await sleep(Math.max(0, waybackAt + WAYBACK_WAIT_MS - Date.now()))
    waybackAt = Date.now()
  }
  for (const [i, t] of todo.entries()) {
    const name = outNameOf(t, file)
    let ok = existsSync(`${PUBLIC_DIR}${name}`)
    let via = "保存済み"
    if (!ok) {
      const dead = DEAD_PREFIXES.some((p) => t.photo.startsWith(p))
      let buf = dead ? null : await getImage(t.photo, { quiet: wayback })
      via = "元URL"
      try {
        if (!buf && wayback) {
          await waybackPace()
          const ts = await waybackSnapshot(t.photo)
          if (ts) {
            await waybackPace()
            buf = await getImage(waybackUrl(t.photo, ts))
            via = `Wayback ${ts}`
          }
        }
      } catch (e) {
        if (!(e instanceof RateLimited)) throw e
        save()
        console.error(
          `レート制限が解けないので中断 (${e.message})。\n` +
            `保存 ${saved}件 / 失敗 ${failed}件 / 未処理 ${todo.length - i}件。` +
            `1時間以上あけて同じコマンドで続きから再実行する`
        )
        process.exit(1)
      }
      ok = !!buf && (await saveWebp(buf, name))
      if (!dead) await sleep(WAIT_MS)
    }
    if (ok) {
      replaced.set(t.photo, `/images/photos/${name}`)
      t.photo = `/images/photos/${name}`
      saved++
      console.log(`  ✓ ${t.name} (${via}) -> ${t.photo}`)
    } else {
      failed++
      console.log(`  - ${t.name} 取得できず ${t.photo}`)
    }
    if ((i + 1) % 25 === 0) {
      save()
      console.log(
        `[${i + 1}/${todo.length}] 保存 ${saved}件 / 失敗 ${failed}件`
      )
    }
  }
  save()
  console.log(`${file}: 保存 ${saved}件 / 失敗 ${failed}件`)
}

const main = async () => {
  const args = process.argv.slice(2)
  const limitArg = args.find((a) => a.startsWith("--limit="))
  const opts = {
    limit: limitArg ? Number(limitArg.split("=")[1]) : undefined,
    wayback: !args.includes("--no-wayback"),
  }
  const files = args.filter((a) => !a.startsWith("--"))
  for (const file of files.length ? files : DEFAULT_FILES)
    await processFile(file, opts)
  rmSync(TMP_DIR, { recursive: true, force: true })
}

await main()
