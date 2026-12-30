// 写真がない・リンク切れの芸人とグループの写真を Wikimedia Commons から取得し、
// public/images/photos/commons-<ノードID>.webp と data/commons-photos.json に保存する。
// 対象は data/wiki-profiles.json で Wikipedia の記事が見つかっているもの。記事の代表画像のうち、
// 自由に使えるライセンス（CC BY / CC BY-SA / CC0 / パブリックドメイン）の写真だけを、作者・ライセンスと一緒に取り込む。
//   npx tsx scripts/collect-commons-photos.ts
// 取得済みのものは飛ばす。新しく取れた写真は、本人が写っているかを必ず目で確かめ、違えば EXCLUDED に足す。
// 要 cwebp（apt install webp / brew install webp）
import {
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { fileURLToPath } from "node:url"
import type { FallbackPhotosDump } from "@/lib/fallback-photos"
import { graph } from "@/lib/db"
import type { WikiProfileDump } from "@/lib/wiki-profiles"
import { sleep } from "./wikipedia"
import { toWebp } from "./to-webp.mjs"

// 使わない写真。別人・集合写真・相方と並んだ写真など
const EXCLUDED = new Set([
  "p:toshimitsu", // 東海オンエアのとしみつ（同名の別人）の記事
  "p:matsunosuke", // 1955年の集合写真
  "p:hakase", // 浅草キッドの2人の写真
  "p:machiurapink", // 2人の写真
  "p:adachi", // ワチュワナドゥの2人の写真
  "p:yoshikosan", // ワチュワナドゥの2人の写真
  "p:miyasakohiroyuki", // 串カツ店の店頭の写真
  "p:takahirakuruma", // 令和ロマンの2人の写真
  "p:ikariyachosuke", // ザ・ドリフターズの集合写真
])
// 記事の代表画像が本人の写真ではないもの（花・飲み物・劇場・家紋・ロゴ）
const NOT_PORTRAIT =
  /\.(?:svg|gif)$|^Prunus_mume|^Red_Wine|^Namba_Grand|^丸に|sankaimatsu|_logo\./i
const FREE = /^(?:CC BY(?:-SA)? [\d.]+|CC0|Public domain)/

const path = (p: string) => fileURLToPath(new URL(p, import.meta.url))
const OUT = path("../data/commons-photos.json")
const PHOTOS = path("../public/images/photos/")
const TMP = path("../tmp/photos/")
const HEADERS = { "User-Agent": "geinin-research/0.1 (geinin.reload.co.jp)" }

// 429・5xx は待ってから最大5回やり直す
const get = async (url: string) => {
  for (let n = 0; ; n++) {
    const res = await fetch(url, { headers: HEADERS })
    await sleep(1000)
    if (res.ok) return res
    if (n >= 5 || (res.status !== 429 && res.status < 500))
      throw new Error(`${res.status} ${url}`)
    await sleep((Number(res.headers.get("retry-after")) || 10) * 1000)
  }
}
const query = async (host: string, params: Record<string, string>) => {
  const res = await get(
    `https://${host}/w/api.php?${new URLSearchParams({
      action: "query",
      format: "json",
      formatversion: "2",
      ...params,
    })}`
  )
  return (await res.json()).query
}
const chunks = (xs: string[]) =>
  Array.from({ length: Math.ceil(xs.length / 50) }, (_, i) =>
    xs.slice(i * 50, i * 50 + 50)
  )
const plain = (html?: string) =>
  html
    ?.replace(/<[^>]*>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim() || null

type Rename = { from: string; to: string }
// 記事名 → 代表画像のファイル名
const pageImages = async (titles: string[]) => {
  const found = new Map<string, string>()
  for (const batch of chunks(titles)) {
    const q = await query("ja.wikipedia.org", {
      prop: "pageimages",
      piprop: "name",
      pilimit: "50",
      redirects: "1",
      titles: batch.join("|"),
    })
    const renames = new Map(
      [...(q.normalized ?? []), ...(q.redirects ?? [])].map((r: Rename) => [
        r.from,
        r.to,
      ])
    )
    const resolve = (t: string): string =>
      renames.has(t) ? resolve(renames.get(t)!) : t
    const images = new Map<string, string | undefined>(
      q.pages.map((p: { title: string; pageimage?: string }) => [
        p.title,
        p.pageimage,
      ])
    )
    for (const t of batch) {
      const image = images.get(resolve(t))
      if (image) found.set(t, image)
    }
  }
  return found
}

type ImageInfo = {
  thumburl: string
  descriptionurl: string
  extmetadata: Record<string, { value: string } | undefined>
}
const imageInfos = async (files: string[]) => {
  const found = new Map<string, ImageInfo>()
  for (const batch of chunks(files)) {
    const q = await query("commons.wikimedia.org", {
      prop: "imageinfo",
      iiprop: "url|extmetadata",
      iiurlwidth: "400",
      iiextmetadatafilter: "LicenseShortName|LicenseUrl|Artist",
      titles: batch.map((f) => `File:${f}`).join("|"),
    })
    for (const p of q.pages as { title: string; imageinfo?: ImageInfo[] }[])
      if (p.imageinfo)
        found.set(
          p.title.replace(/^File:/, "").replaceAll(" ", "_"),
          p.imageinfo[0]
        )
  }
  return found
}

const { nodes: wiki } = JSON.parse(
  readFileSync(path("../data/wiki-profiles.json"), "utf8")
) as WikiProfileDump
const dump: FallbackPhotosDump = existsSync(OUT)
  ? JSON.parse(readFileSync(OUT, "utf8"))
  : { fetched_at: "", nodes: {} }

const targets = [...graph.nodes.values()].flatMap((n) => {
  const title = wiki[n.id]?.title
  return !n.photo && title && !EXCLUDED.has(n.id)
    ? [{ id: n.id, name: n.label, title }]
    : []
})
const images = await pageImages([...new Set(targets.map((t) => t.title))])
const files = [...new Set(images.values())].filter((f) => !NOT_PORTRAIT.test(f))
const infos = await imageInfos(files)

mkdirSync(TMP, { recursive: true })
let added = 0
for (const t of targets) {
  const info = infos.get(images.get(t.title) ?? "")
  const license = plain(info?.extmetadata.LicenseShortName?.value)
  if (!info || !license || !FREE.test(license)) continue
  const name = `commons-${t.id.replace(":", "-")}.webp`
  const tmp = `${TMP}${name}.src`
  try {
    const res = await get(info.thumburl)
    writeFileSync(tmp, new Uint8Array(await res.arrayBuffer()))
    await toWebp(tmp, `${PHOTOS}${name}`)
  } catch (e) {
    console.warn(`取得失敗 ${t.name}: ${(e as Error).message}`)
    continue
  } finally {
    rmSync(tmp, { force: true })
  }
  dump.nodes[t.id] = {
    photo: `/images/photos/${name}`,
    page: info.descriptionurl,
    author: plain(info.extmetadata.Artist?.value),
    license,
    license_url: info.extmetadata.LicenseUrl?.value ?? null,
  }
  added++
  console.log(`${t.id} ${t.name} (${license}) ${info.descriptionurl}`)
}
dump.fetched_at = new Date().toLocaleDateString("sv-SE", {
  timeZone: "Asia/Tokyo",
})
writeFileSync(OUT, `${JSON.stringify(dump, null, 2)}\n`)
console.log(`対象${targets.length}件中、写真を足したのは${added}件`)
