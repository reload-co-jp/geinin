import { readdirSync } from "node:fs"
import {
  db,
  edgeIndex,
  graph,
  groupsOfPerson,
  membersOfGroup,
  sameName,
} from "@/lib/db"
import { linksOf } from "@/lib/graph"
import {
  mergeNews,
  strictNews,
  surelyAbout,
  type LatestArticle,
} from "@/lib/latest"
import { newsCoverage, newsMonths, type Count } from "@/lib/charts"
import { stageRank } from "@/lib/m1"
import {
  NEWS_DIR,
  newsShardOf,
  readNewsShard,
  type NewsEntry,
} from "@/lib/news"

// 全シャードのニュースを、本人の記事だけの 1 本のタイムライン（新しい順）にまとめる。
// サーバー側の静的生成専用。全件を読むので、最初に使うときに一度だけ組み立てる

const name = (id: string) => graph.nodes.get(id)?.label ?? id

// 相方・コンビ名・師弟など関係者の名前。見出しにあれば本人の記事とみなす
export const relatedNames = (id: string) =>
  linksOf(edgeIndex, id)
    .filter((l) => /^[pg]:/.test(l.other) && l.edge.kind !== "doki")
    .map((l) => name(l.other))

export type NewsTimeline = { articles: LatestArticle[]; fetchedAt: string }

let cache: NewsTimeline | null = null

export const newsTimeline = (): NewsTimeline => {
  if (cache) return cache
  let fetchedAt = ""
  function* entries(): Generator<[string, NewsEntry]> {
    for (const file of readdirSync(NEWS_DIR).filter((f) => f.endsWith(".json")))
      for (const [id, entry] of Object.entries(
        readNewsShard(NEWS_DIR, file.slice(0, -5))
      )) {
        const k = graph.nodes.get(id)?.kind
        if (k !== "person" && k !== "group") continue
        // 同名の芸人がいると、記事がどちらのものか分からないので外す
        if (sameName(id).length) continue
        if (entry.fetched_at > fetchedAt) fetchedAt = entry.fetched_at
        yield [id, entry]
      }
  }
  const articles = mergeNews(entries(), (id, items) =>
    strictNews(items, name(id), relatedNames(id))
  )
  cache = { articles, fetchedAt }
  return cache
}

// 準々決勝以上に進んだ名義（予選は M-1 だけが登録されている）
const advanced = new Set(
  db.competitionResults
    .filter((r) => stageRank(r.stage) >= stageRank("準々決勝"))
    .map((r) => r.entrant_id)
)

// 画像だけのページや SNS のプロフィールは、記事として並べない
const NOT_STORY = /画像ギャラリー|画像\s*\d+\s*\/| on X$/

// 記事が確かにその芸人・コンビのものか（出身地・生まれ年のまとめ用）
export const isAbout = (nodeId: string, title: string) => {
  if (NOT_STORY.test(title.normalize("NFKC"))) return false
  const key = nodeId.slice(2)
  const person = nodeId.startsWith("p:")
  const groups = person ? (groupsOfPerson.get(key) ?? []) : []
  const partners = person
    ? groups.flatMap((g) => [
        `g:${g.group_id}`,
        ...(membersOfGroup.get(g.group_id) ?? [])
          .filter((m) => m.person_id !== key)
          .map((m) => `p:${m.person_id}`),
      ])
    : (membersOfGroup.get(key) ?? []).map((m) => `p:${m.person_id}`)
  return surelyAbout(title, {
    name: name(nodeId),
    partners: partners.map(name),
    inGroup: groups.some((g) => g.status === "current"),
    known: Boolean(graph.nodes.get(nodeId)?.photo) || advanced.has(nodeId),
  })
}

// 同じ顔ぶれの記事は似た話題なので、新しい 1 件だけ残す
export const onePerCast = (articles: LatestArticle[]) => {
  const seen = new Set<string>()
  return articles.filter((a) => {
    const cast = a.nodes.toSorted().join()
    return !seen.has(cast) && !!seen.add(cast)
  })
}

// 月ごとの記事数を出すのに必要な、記事をもれなく保存できている月数と本人の記事数
const MIN_MONTHS = 3
const MIN_ARTICLES = 3

// 本人の記事の月ごとの件数。シャードを開くたびに全員分を数え、記事本体は保持しない
const monthsCache = new Map<string, Map<string, Count[]>>()
export const newsMonthsOf = (nodeId: string): Count[] => {
  const shard = newsShardOf(nodeId)
  let data = monthsCache.get(shard)
  if (!data) {
    data = new Map(
      Object.entries(readNewsShard(NEWS_DIR, shard)).flatMap(
        ([id, entry]): [string, Count[]][] => {
          // 同名の芸人がいると、記事がどちらのものか分からないので外す
          if (!graph.nodes.has(id) || sameName(id).length) return []
          const months = newsCoverage(entry)
          if (months.length < MIN_MONTHS) return []
          const articles = mergeNews([[id, entry]], (_, items) =>
            strictNews(items, name(id), relatedNames(id))
          ).filter((a) => a.date >= months[0] && isAbout(id, a.title))
          return articles.length >= MIN_ARTICLES
            ? [[id, newsMonths(months, articles)]]
            : []
        }
      )
    )
    monthsCache.set(shard, data)
  }
  return data.get(nodeId) ?? []
}
