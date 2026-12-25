// 趣味・特技のページに添える読みもの（傾向・組み合わせ・成績・ニュース）。
// どれも登録済みのデータと公式プロフィールの表記だけから組み立てる
import { graph, personById } from "@/lib/db"
import type { LatestArticle } from "@/lib/latest"
import { isAbout, newsTimeline, onePerCast } from "@/lib/news-timeline"
import { raceStats, type RaceStats } from "@/lib/race-stats"
import { others } from "./reasons"
import {
  topicBySlug,
  topics,
  topicsOf,
  total,
  type Member,
  type Topic,
} from "./model"

const personOf = (id: string) => personById.get(id.slice(2))

const tally = (keys: string[]) =>
  [...Map.groupBy(keys, (k) => k)].map(([k, xs]): [string, number] => [
    k,
    xs.length,
  ])
const byCount = (a: [string, number], b: [string, number]) =>
  b[1] - a[1] || (a[0] < b[0] ? -1 : 1)

// 生まれた年代（1980年代 など）ごとの人数。古い順
const decadeOf = (id: string) => {
  const y = Number(personOf(id)?.birth_date?.slice(0, 4))
  return y >= 1900 ? `${Math.floor(y / 10) * 10}年代` : null
}
export const decades = (members: Member[]) =>
  tally(members.flatMap((m) => decadeOf(m.id) ?? [])).toSorted(([a], [b]) =>
    a < b ? -1 : 1
  )

export const prefecturesOf = (members: Member[], limit = 5) =>
  tally(members.flatMap((m) => personOf(m.id)?.birthplace ?? []))
    .toSorted(byCount)
    .slice(0, limit)

// 一緒に挙げている人の多い趣味・特技。
// 人数だけだと野球や映画ばかりになるので、全体での割合の何倍かで比べる
const MIN_SHARED = 5
export type Pair = { topic: Topic; count: number; lift: number }
export const relatedTopics = (t: Topic, limit = 5): Pair[] =>
  tally(
    t.members.flatMap((m) =>
      topicsOf(m.id)
        .filter((x) => x !== t)
        .map((x) => x.slug)
    )
  )
    .flatMap(([slug, count]) => {
      const topic = topicBySlug.get(slug)!
      const lift = count / t.members.length / (topic.members.length / total)
      return count >= MIN_SHARED && lift > 1 ? [{ topic, count, lift }] : []
    })
    .toSorted((a, b) => b.lift - a.lift || b.count - a.count)
    .slice(0, limit)

// 重なりの強い趣味・特技の組み合わせ（全種類から）
const MIN_PAIR = 10
export const strongPairs = (limit = 8) =>
  topics
    .filter((t) => !t.umbrella)
    .flatMap((a, i) =>
      relatedTopics(a, Infinity)
        .filter((p) => topics.indexOf(p.topic) > i && p.count >= MIN_PAIR)
        .map((p) => ({ ...p, from: a }))
    )
    .toSorted((a, b) => b.lift - a.lift)
    .slice(0, limit)

// 種類の多い芸人
export const versatile = (limit = 10) =>
  [...new Map(topics.flatMap((t) => t.members).map((m) => [m.id, m])).values()]
    .map((m) => ({ ...m, topics: topicsOf(m.id) }))
    .toSorted((a, b) => b.topics.length - a.topics.length)
    .slice(0, limit)

// 2種類以上の趣味・特技が共通する組。3人以上の組は、共通するメンバーの顔ぶれごとに数え、一番多いものを出す
export const likeMinded = (limit = 10) => {
  const seen = new Set<string>()
  return [
    ...Map.groupBy(
      topics
        .filter((t) => !t.umbrella)
        .flatMap((t) => t.groups.map((g) => ({ g, t }))),
      ({ g }) => [g.id, ...g.members.map((m) => m.id).toSorted()].join()
    ).values(),
  ]
    .map((xs) => ({ ...xs[0].g, topics: xs.map(({ t }) => t) }))
    .filter((g) => g.topics.length > 1)
    .toSorted((a, b) => b.topics.length - a.topics.length)
    .filter((g) => !seen.has(g.id) && !!seen.add(g.id))
    .slice(0, limit)
}

// 生まれた年代ごとに、挙げている割合の高い種類
const MIN_GENERATION = 40
export const generations = (() => {
  const ids = new Set(topics.flatMap((t) => t.members.map((m) => m.id)))
  return [...Map.groupBy(ids, decadeOf)]
    .flatMap(([decade, people]) =>
      decade && people.length >= MIN_GENERATION
        ? [
            {
              decade,
              people: people.length,
              top: tally(
                people.flatMap((id) => topicsOf(id).map((t) => t.slug))
              )
                .toSorted(byCount)
                .slice(0, 5)
                .map(([slug, n]) => ({
                  topic: topicBySlug.get(slug)!,
                  percent: Math.round((n / people.length) * 100),
                })),
            },
          ]
        : []
    )
    .toSorted((a, b) => (a.decade < b.decade ? -1 : 1))
})()

// 段位・記録・経歴など、具体的な数字や補足のある表記
const DETAILED = /[(「].{3,}|\d|段|優勝|資格|免許|大会|連載/
// 記録や資格の分かるものを先に出す
const RECORD = /\d|段|位|優勝|出場|資格|免許|監督|連載|経営|選抜/
export const details = (t: Topic, limit = 8) => {
  // コンビで同じ文面を載せていることがあるので、同じ表記は1人だけ
  const seen = new Set<string>()
  return t.members
    .flatMap((m) => {
      const word = m.words
        .filter((w) => w.length >= 8 && w.length <= 60 && DETAILED.test(w))
        .toSorted((a, b) => b.length - a.length)[0]
      return word && !seen.has(word) && seen.add(word)
        ? [{ member: m, word }]
        : []
    })
    .toSorted(
      (a, b) => Number(RECORD.test(b.word)) - Number(RECORD.test(a.word))
    )
    .slice(0, limit)
}

const statsCache = new Map<string, RaceStats>()
export const topicStats = (t: Topic) => {
  const stats =
    statsCache.get(t.slug) ?? raceStats(t.members.map((m) => [m.id]))
  statsCache.set(t.slug, stats)
  return stats
}

// 趣味の話題として並べるのにふさわしくない記事
const NOT_HOBBY = /改名|解散|脱退|がん|癌|治療|入院|手術|死去|逮捕|書類送検/

// 見出しにその趣味・特技の語がある、本人の記事。芸名やコンビ名に含まれる語は数えない
const articlesCache = new Map<string, LatestArticle[]>()
const topicArticles = (t: Topic) => {
  const hit = articlesCache.get(t.slug)
  if (hit) return hit
  const ids = new Set(t.members.map((m) => m.id))
  for (const p of others(t)) ids.add(p.id)
  const articles = newsTimeline().articles.flatMap((a) => {
    const title = a.nodes.reduce(
      (s, id) => s.replaceAll(graph.nodes.get(id)?.label ?? id, " "),
      a.title.normalize("NFKC")
    )
    if (!t.match.test(title) || t.except?.test(title) || NOT_HOBBY.test(title))
      return []
    const nodes = a.nodes.filter((id) => ids.has(id) && isAbout(id, a.title))
    return nodes.length ? [{ ...a, nodes }] : []
  })
  articlesCache.set(t.slug, articles)
  return articles
}
export const topicNews = (t: Topic, limit = 8) =>
  onePerCast(topicArticles(t)).slice(0, limit)
// 芸人ごとの、いちばん新しい記事
export const newsByPerson = (t: Topic) => {
  const latest = new Map<string, LatestArticle>()
  for (const a of topicArticles(t))
    for (const id of a.nodes) if (!latest.has(id)) latest.set(id, a)
  return latest
}
