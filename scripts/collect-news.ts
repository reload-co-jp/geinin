// Google News RSS から芸人・グループの記事を差分で収集し、data/news/<シャード>.json に保存する。
// - 前回の取得日（fetched_at）以降の記事だけを検索し、未保存の記事だけを足す。保存済みの記事は消さない
// - 本人の記事が最近出ているノードは7日、しばらく出ていないノードは14日・30日の間隔で取り直す
// - 新しく見つかった本人の記事だけを tmp/news-diff-<日時>.tsv に書き出す。
//   data/news 全体やログを読まなくても、これだけ見れば今回の変化が分かる
//   npx tsx scripts/collect-news.ts [--all] [--limit 件数]
//     --all    間隔に関係なく全件を確認する（検索は差分のまま）
//     --limit  今回確認する件数の上限
import { mkdirSync, writeFileSync } from "node:fs"
import { parseArgs } from "node:util"
import { db } from "@/lib/db"
import { mergeNews, strictNews } from "@/lib/latest"
import {
  NEWS_DIR,
  mergeArticles,
  needsRefresh,
  newArticles,
  newsRssUrl,
  newsShardOf,
  newsSince,
  parseRss,
  readNewsShard,
  refreshDaysOf,
  relevantNews,
  sortAndLimit,
  writeNewsShard,
  type NewsEntry,
  type NewsShard,
} from "@/lib/news"
import { relatedNames } from "@/lib/news-timeline"

const WAIT_MS = 1000
// 1回の取得で足す件数（新しい順）。画面に出すのは最大5件
const MAX_ARTICLES = 5
// 429（アクセス過多）が返ったら、この時間だけ間を空けて取り直す
const RETRY_WAITS_MS = [30_000, 60_000, 120_000]
const SAVE_EVERY = 20
const LOG_EVERY = 500
// data/updates.json への登録が要りそうな見出し。ログにも出す
const CHANGE_WORDS =
  /解散|脱退|改名|移籍|退所|契約(終了|解除|解消)|活動(休止|再開)|引退|結成|死去|亡くな|逝去/
const MAX_LOGGED_CHANGES = 30
const HEADERS = {
  "User-Agent": "geinin-db importer (news collection, 1 req/s)",
  "Accept-Language": "ja",
}

// 読み込んだシャードと、未保存の変更があるシャード
const shards = new Map<string, NewsShard>()
const dirty = new Set<string>()
const shardOf = (shard: string) => {
  let data = shards.get(shard)
  if (!data) shards.set(shard, (data = readNewsShard(NEWS_DIR, shard)))
  return data
}
const save = () => {
  for (const shard of dirty) writeNewsShard(NEWS_DIR, shard, shards.get(shard)!)
  dirty.clear()
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
const get = async (url: string, attempt = 0): Promise<string | null> => {
  let limited = false
  const startedAt = Date.now()
  try {
    const res = await fetch(url, { headers: HEADERS })
    if (res.ok) {
      const body = await res.text()
      // 確認画面などの HTML を「記事なし」と扱うと、その期間の記事を取りこぼす
      if (body.includes("<rss")) return body
      console.warn(`${url} RSS ではない応答`)
    } else {
      limited = res.status === 429
      console.warn(`${url} HTTP ${res.status}`)
    }
  } catch (e) {
    console.warn(`${url} ${(e as Error).message}`)
  } finally {
    // 応答にかかった時間を差し引き、リクエストの開始間隔を WAIT_MS に保つ
    await sleep(Math.max(0, WAIT_MS - (Date.now() - startedAt)))
  }
  if (limited && attempt < RETRY_WAITS_MS.length) {
    await sleep(RETRY_WAITS_MS[attempt])
    return get(url, attempt + 1)
  }
  return null
}

const { values: args } = parseArgs({
  options: {
    all: { type: "boolean", default: false },
    limit: { type: "string" },
  },
})
const limit = args.limit === undefined ? Infinity : Number(args.limit)
if (!(limit > 0)) throw new Error("--limit には1以上の数を指定する")

const now = new Date()
// id 自体には接頭辞が無いので、people は p:、groups は g: を付けてノードIDにする
const nodes = [
  ...db.people.map((e) => ({ nodeId: `p:${e.id}`, name: e.name })),
  ...db.groups.map((e) => ({ nodeId: `g:${e.id}`, name: e.name })),
].filter((t) => t.name.trim()) // 名前が空では検索できない
const due = nodes.filter(({ nodeId, name }) => {
  const entry = shardOf(newsShardOf(nodeId))[nodeId]
  if (args.all || !entry) return true
  const relevant = relevantNews(entry.items, name, relatedNames(nodeId))
  return needsRefresh(entry.fetched_at, now, refreshDaysOf(relevant, now))
})
const targets = due.slice(0, limit)
console.log(
  `全${nodes.length}件 / 取得時期 ${due.length}件 / 今回 ${targets.length}件`
)

// 今回見つかった記事。初めて取得したノードの過去記事は「変化」ではないので含めない
const found = new Map<string, NewsEntry>()
const names = new Map(nodes.map((n) => [n.nodeId, n.name]))
const diff = () =>
  mergeNews(found, (id, items) =>
    strictNews(items, names.get(id)!, relatedNames(id))
  )
const stamp = now.toISOString().slice(0, 19).replaceAll(/[-:]/g, "")
const reportPath = `tmp/news-diff-${stamp}.tsv`
const saveAll = () => {
  save()
  if (!found.size) return
  mkdirSync("tmp", { recursive: true })
  const rows = diff().map((a) =>
    [a.date, a.nodes.join(","), a.title, a.source]
      .map((v) => v.replace(/\s+/g, " "))
      .join("\t")
  )
  writeFileSync(
    reportPath,
    ["date\tnodes\ttitle\tsource", ...rows].join("\n") + "\n"
  )
}

let added = 0
let failed = 0
for (const [i, { nodeId, name }] of targets.entries()) {
  const shard = newsShardOf(nodeId)
  const entry = shardOf(shard)[nodeId]
  const since = newsSince(entry?.fetched_at ?? null)
  const startedAt = new Date().toISOString()
  const xml = await get(newsRssUrl(name, since))
  if (xml) {
    const existing = entry?.items ?? []
    const fresh = sortAndLimit(
      newArticles(existing, parseRss(xml), since),
      MAX_ARTICLES
    )
    shardOf(shard)[nodeId] = {
      fetched_at: startedAt,
      items: fresh.length ? mergeArticles(existing, fresh) : existing,
    }
    dirty.add(shard)
    added += fresh.length
    if (since && fresh.length)
      found.set(nodeId, { fetched_at: startedAt, items: fresh })
  } else {
    // 失敗時は既存の記事と取得日時を残し、次回に同じ範囲から取り直す
    failed++
  }

  if ((i + 1) % SAVE_EVERY === 0) saveAll()
  if ((i + 1) % LOG_EVERY === 0)
    console.log(`  ${i + 1}/${targets.length} 追加 ${added}件 失敗 ${failed}件`)
}
saveAll()

const articles = diff()
console.log(
  `完了: 確認 ${targets.length}件 / 追加 ${added}件 / 失敗 ${failed}件`
)
if (found.size)
  console.log(`本人の新着記事 ${articles.length}件: ${reportPath}`)
const changes = articles.filter((a) => CHANGE_WORDS.test(a.title))
if (changes.length) {
  console.log(`解散・改名などの見出し ${changes.length}件:`)
  for (const a of changes.slice(0, MAX_LOGGED_CHANGES))
    console.log(`  ${a.date} ${a.title} [${a.nodes.join(",")}]`)
  if (changes.length > MAX_LOGGED_CHANGES)
    console.log(`  ほか${changes.length - MAX_LOGGED_CHANGES}件`)
}
