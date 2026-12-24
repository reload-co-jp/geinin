// 公式プロフィールページに載っている YouTube チャンネルと登録者数を集め、data/youtube.json に保存する。
// プロフィールは未調査のページだけを調べ、チャンネルページ（登録者数）は毎回取り直す。1秒1リクエスト。
//   npx tsx scripts/collect-youtube.ts [--channels]
// --channels はプロフィールを調べず、登録者数だけを取り直す
import { existsSync, readFileSync, writeFileSync } from "node:fs"
import { extraChannels } from "@/data/youtube-extra"
import { db } from "@/lib/db"
import { channelUrls, subscribersOf, type YoutubeDump } from "@/lib/youtube"

const OUT = new URL("../data/youtube.json", import.meta.url)
const WAIT_MS = 1000
const HEADERS = {
  "User-Agent": "geinin-db importer (fact extraction, 1 req/s)",
  "Accept-Language": "ja",
}

const dump: YoutubeDump = existsSync(OUT)
  ? JSON.parse(readFileSync(OUT, "utf8"))
  : { fetched_at: "", pages: {}, channels: {} }
const save = () => {
  dump.fetched_at = new Date().toLocaleDateString("sv-SE", {
    timeZone: "Asia/Tokyo",
  })
  writeFileSync(OUT, `${JSON.stringify(dump, null, 2)}\n`)
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
// 前のリクエストの開始から WAIT_MS 空ける
const get = async (url: string) => {
  const next = sleep(WAIT_MS)
  try {
    const res = await fetch(url, { headers: HEADERS })
    if (res.ok) return await res.text()
    console.warn(`${url} HTTP ${res.status}`)
  } catch (e) {
    console.warn(`${url} ${(e as Error).message}`)
  } finally {
    await next
  }
  return null
}

const used = new Set([...db.people, ...db.groups].flatMap((e) => e.source_ids))
const todo = db.sources.filter(
  (s) =>
    !process.argv.includes("--channels") &&
    s.source_type === "official" &&
    s.source_url &&
    used.has(s.id) &&
    !(s.id in dump.pages)
)
console.log(`プロフィール ${todo.length}件`)
for (const [i, s] of todo.entries()) {
  const html = await get(s.source_url!)
  if (html !== null) dump.pages[s.id] = channelUrls(html)
  if (i % 50 === 49) {
    save()
    console.log(`${i + 1}/${todo.length}`)
  }
}

const urls = [
  ...new Set([
    ...Object.values(dump.pages).flat(),
    ...extraChannels.map((c) => c.url),
  ]),
]
console.log(`チャンネル ${urls.length}件`)
let opened = 0
let counted = 0
for (const url of urls) {
  const html = await get(url)
  const id = html?.match(/"externalId":"(UC[\w-]{22})"/)?.[1]
  const title = html?.match(/<meta property="og:title" content="([^"]*)"/)?.[1]
  const subscribers = html ? subscribersOf(html) : null
  if (html) opened++
  if (subscribers) counted++
  // YouTube がページの作りを変えると1件も読めなくなる。空の値で上書きする前に止める
  if (opened === 20 && counted === 0)
    throw new Error("登録者数を読み取れない。subscribersOf を見直す")
  dump.channels[url] =
    id && title
      ? {
          url: `https://www.youtube.com/channel/${id}`,
          title: title.replace(/&amp;/g, "&").replace(/&#39;/g, "'"),
          // 今回読めなかったら前回の値を残す
          subscribers: subscribers ?? dump.channels[url]?.subscribers ?? null,
        }
      : (dump.channels[url] ?? null)
}
save()
console.log(`保存しました（登録者数 ${counted}/${urls.length}件）`)
