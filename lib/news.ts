import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"

// Google News RSS から取得した記事
export type NewsArticle = {
  title: string
  link: string
  pubDate: string // RFC 822 形式
  source: string // ニュース提供元
}

// 1ノード分の保存内容
export type NewsEntry = {
  fetched_at: string // 最後に取得できた日時（ISO 8601）
  items: NewsArticle[]
}

// data/news/<シャード>.json の中身。ノードID（p:xxx, g:xxx）→ NewsEntry
export type NewsShard = Record<string, NewsEntry>

// 全ノードを 1 ファイルにすると数十 MB になり、読み込むだけでテストやビルドが
// メモリ不足になるため、ノードIDのハッシュで 256 ファイルに分け、必要な分だけ読む
export const NEWS_DIR = join(process.cwd(), "data", "news")
const SHARD_COUNT = 256

// ノードIDの属するシャード名（"00"〜"ff"）。FNV-1a 32bit
export const newsShardOf = (nodeId: string): string => {
  let h = 0x811c9dc5
  for (let i = 0; i < nodeId.length; i++) {
    h ^= nodeId.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return ((h >>> 0) % SHARD_COUNT).toString(16).padStart(2, "0")
}

export const readNewsShard = (dir: string, shard: string): NewsShard => {
  const path = join(dir, `${shard}.json`)
  return existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : {}
}

// Prettier と同じ整形で書き出す（取り直しても、変わった行だけが Git の差分になる）
export const writeNewsShard = (dir: string, shard: string, data: NewsShard) => {
  mkdirSync(dir, { recursive: true })
  const sorted = Object.fromEntries(
    Object.keys(data)
      .sort()
      .map((id) => [id, data[id]])
  )
  writeFileSync(
    join(dir, `${shard}.json`),
    `${JSON.stringify(sorted, null, 2)}\n`
  )
}

// Google News RSS の URL を生成（名前をクエリに含める）。
// since（YYYY-MM-DD）を渡すと、その日以降の記事だけを検索する
export const newsRssUrl = (name: string, since?: string | null) =>
  `https://news.google.com/rss/search?q=${encodeURIComponent(since ? `${name} after:${since}` : name)}&hl=ja&gl=JP&ceid=JP:ja`

const DAY_MS = 24 * 60 * 60 * 1000
// 検索に載るのが遅れた記事を拾えるよう、前回の取得日より少し前から検索する
const OVERLAP_DAYS = 2
// 前回の取得日時から、差分として検索する最初の日を決める。未取得なら null（全期間）
export const newsSince = (fetchedAt: string | null): string | null => {
  const t = fetchedAt ? new Date(fetchedAt).getTime() : NaN
  return isNaN(t)
    ? null
    : new Date(t - OVERLAP_DAYS * DAY_MS).toISOString().slice(0, 10)
}

// 取り直す間隔（日）。本人の記事が最近出ているほど短く、しばらく出ていなければ長くする
export const refreshDaysOf = (relevant: NewsArticle[], now: Date): number => {
  const latest = relevant.reduce(
    (max, a) => Math.max(max, new Date(a.pubDate).getTime() || 0),
    0
  )
  const age = (now.getTime() - latest) / DAY_MS
  return age < 30 ? 7 : age < 180 ? 14 : 30
}

// RFC 822 日付を ISO 8601 (YYYY-MM-DD) に変換
export const parseRfc822 = (date: string): string | null => {
  const d = new Date(date)
  return isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10)
}

// RSS XML をパースして記事を抽出
export const parseRss = (xml: string): NewsArticle[] => {
  const items: NewsArticle[] = []
  // <item>...</item> を抽出（正規表現で簡易的に）
  const itemMatches = xml.matchAll(/<item>([\s\S]*?)<\/item>/g)
  for (const m of itemMatches) {
    const itemXml = m[1]
    const title =
      itemXml.match(
        /<title><!\[CDATA\[([\s\S]*?)\]\]><\/title>|<title>([\s\S]*?)<\/title>/
      )?.[1] ?? itemXml.match(/<title>([\s\S]*?)<\/title>/)?.[1]
    const link =
      itemXml.match(
        /<link><!\[CDATA\[([\s\S]*?)\]\]><\/link>|<link>([\s\S]*?)<\/link>/
      )?.[1] ?? itemXml.match(/<link>([\s\S]*?)<\/link>/)?.[1]
    const pubDate = itemXml.match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1]
    const source = itemXml.match(/<source[^>]*>([\s\S]*?)<\/source>/)?.[1]

    if (title && link && pubDate) {
      items.push({
        title: title.replace(/<!\[CDATA\[|\]\]>/g, "").trim(),
        link: link.replace(/<!\[CDATA\[|\]\]>/g, "").trim(),
        pubDate: pubDate.trim(),
        source:
          source?.replace(/<!\[CDATA\[|\]\]>/g, "").trim() ?? "Google News",
      })
    }
  }
  return items
}

// 記事を日付の新しい順に並べ、指定数まで絞る
export const sortAndLimit = (
  articles: NewsArticle[],
  limit: number
): NewsArticle[] =>
  articles
    .filter((a) => parseRfc822(a.pubDate)) // 有効な日付のみ
    .sort((a, b) =>
      parseRfc822(b.pubDate)!.localeCompare(parseRfc822(a.pubDate)!)
    )
    .slice(0, limit)

const articleKeys = (a: NewsArticle) => [a.link, `${a.title}\u0000${a.source}`]

// 取得した記事のうち、まだ保存していないものだけを返す。
// since より古い記事は差分ではないので除く（after: を付けた検索にも混ざることがある）
export const newArticles = (
  existing: NewsArticle[],
  fetched: NewsArticle[],
  since: string | null = null
): NewsArticle[] => {
  const known = new Set(existing.flatMap(articleKeys))
  return fetched.filter(
    (a) =>
      !articleKeys(a).some((k) => known.has(k)) &&
      (!since || (parseRfc822(a.pubDate) ?? "") >= since)
  )
}

// 新しく取得した記事を既存の記事に足す。前回までの記事は消さずに残し、
// 同じ記事（リンクか、見出しと提供元が同じもの）は新しく取得した方を使う
export const mergeArticles = (
  existing: NewsArticle[],
  fresh: NewsArticle[]
): NewsArticle[] => {
  const seen = new Set<string>()
  const merged: NewsArticle[] = []
  for (const a of [...fresh, ...existing]) {
    const keys = articleKeys(a)
    if (keys.some((k) => seen.has(k))) continue
    keys.forEach((k) => seen.add(k))
    merged.push(a)
  }
  return sortAndLimit(merged, Infinity)
}

// ノードIDから NewsEntry（新しい順に limit 件）を引く。ページの並びとシャードは無関係で、
// 数個だけ保持するとほぼ毎回読み直しになるため、各ノード limit 件に絞って全シャードを保持する
export const newsStore = (dir: string = NEWS_DIR, limit = 5) => {
  const cache = new Map<string, Map<string, NewsEntry>>()
  const shardOf = (shard: string) => {
    let data = cache.get(shard)
    if (!data) {
      data = new Map(
        Object.entries(readNewsShard(dir, shard)).map(([id, entry]) => [
          id,
          {
            fetched_at: entry.fetched_at,
            items: sortAndLimit(entry.items, limit),
          },
        ])
      )
      cache.set(shard, data)
    }
    return data
  }
  return (nodeId: string): NewsEntry | null =>
    shardOf(newsShardOf(nodeId)).get(nodeId) ?? null
}

// 名前で検索した記事には、同じ語を含む別の話題（「水質」なら水質検査）が混ざる。
// 記事の見出しに名前があり、さらに名前が長くて紛れにくいか、相方・コンビ名などの
// 関係者名かお笑いの語を含むものだけを残す
const COMEDY_WORDS = [
  "芸人",
  "お笑い",
  "コンビ",
  "トリオ",
  "漫才",
  "コント",
  "M-1",
  "キングオブコント",
  "R-1",
  "THE W",
  "THE SECOND",
  "吉本",
  "よしもと",
  "NSC",
  "相方",
  "ネタ",
  "ライブ",
]
// これ以上の長さの名前は、見出しに含まれていれば本人の記事とみなす
const DISTINCT_NAME_LENGTH = 5
export const relevantNews = (
  items: NewsArticle[],
  name: string,
  related: string[] = []
): NewsArticle[] => {
  const n = name.normalize("NFKC")
  if (!n) return []
  const context = [...related, ...COMEDY_WORDS]
    .map((w) => w.normalize("NFKC"))
    .filter((w) => w && w !== n)
  return items.filter((a) => {
    const t = a.title.normalize("NFKC")
    if (!t.includes(n)) return false
    return (
      [...n].length >= DISTINCT_NAME_LENGTH ||
      context.some((w) => t.includes(w))
    )
  })
}

// 取得日時を日本時間の「YYYY-MM-DD HH:mm」にする。日付だけのものはそのまま返す
export const formatFetchedAt = (fetchedAt: string): string => {
  if (/^\d{4}-\d{2}-\d{2}$/.test(fetchedAt)) return fetchedAt
  const d = new Date(fetchedAt)
  if (isNaN(d.getTime())) return fetchedAt
  return d.toLocaleString("sv-SE", { timeZone: "Asia/Tokyo" }).slice(0, 16)
}

// 最終取得から refreshDays 日以上経っていれば再取得する
export const needsRefresh = (
  fetchedAt: string | null,
  now: Date,
  refreshDays: number
): boolean => {
  if (!fetchedAt) return true
  const t = new Date(fetchedAt).getTime()
  if (isNaN(t)) return true
  return now.getTime() - t >= refreshDays * DAY_MS
}
