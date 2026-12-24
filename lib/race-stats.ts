import { graph, resultsOf } from "@/lib/db"
import { raceSlugs, rankLabel } from "@/lib/graph"
import { stageRank } from "@/lib/m1"
import type { CompetitionResult } from "@/lib/types"

// 出身地・生まれ年などでまとめた芸人の、賞レース成績の統計（サーバー側の静的生成専用）。
// 登録済みの結果だけを数える。決勝は全大会、準決勝は M-1・キングオブコント・R-1、それより前の予選は M-1 だけが登録されている

// 良い成績が先。決勝の順位 → 順位不明の決勝 → 準決勝以下の段階 → 新しい年
export const compareResults = (a: CompetitionResult, b: CompetitionResult) =>
  stageRank(b.stage) - stageRank(a.stage) ||
  (a.rank ?? Infinity) - (b.rank ?? Infinity) ||
  b.year - a.year ||
  (a.id < b.id ? -1 : 1)

export const resultLabel = (r: CompetitionResult) =>
  r.stage === "決勝" ? rankLabel(r.rank) || "決勝進出" : r.stage

export type PersonRecord = {
  id: string
  best: CompetitionResult
  finals: number
  wins: number
}

export type CompetitionStats = {
  name: string
  slug: string
  // 決勝に進んだ芸人の人数
  people: number
  // 決勝に出たのべ回数。同じコンビの2人が該当しても1回と数える
  entries: number
  wins: number
  // 最高順位と、その順位の結果（新しい順）。順位の登録が無ければ null
  best: { rank: number; results: CompetitionResult[] } | null
}

export type RaceStats = {
  finalists: number
  entries: number
  wins: number
  champions: number
  competitions: CompetitionStats[]
  // 決勝に出たのべ回数の年ごとの内訳（古い順。間の0回の年も含む）
  years: { year: number; entries: number; wins: number }[]
  // M-1 で一番先まで進んだ段階ごとの人数（先の段階から）
  m1Stages: { stage: string; people: number }[]
  // 成績のある芸人（最高成績の良い順）
  records: PersonRecord[]
}

const M1 = "M-1グランプリ"
const isFinal = (r: CompetitionResult) => r.stage === "決勝"
const isWin = (r: CompetitionResult) => isFinal(r) && r.rank === 1

// people は 1人分の芸人ノード id の組。同一人物が複数登録されていれば並べて渡す
export const raceStats = (people: string[][]): RaceStats => {
  const each = people.flatMap((ids) => {
    // ピンでの出場と、所属した（元を含む）コンビ・グループでの出場
    const results = [...new Set(ids.flatMap(resultsOf))]
      .filter((r) => raceSlugs[r.competition_name])
      .toSorted(compareResults)
    return results.length ? [{ id: ids[0], results }] : []
  })
  const finals = [...new Set(each.flatMap((p) => p.results.filter(isFinal)))]
  const count = (f: (r: CompetitionResult) => boolean) =>
    each.filter((p) => p.results.some(f)).length

  const competitions = Object.entries(raceSlugs).flatMap(([name, slug]) => {
    const rs = finals.filter((r) => r.competition_name === name)
    if (!rs.length) return []
    const rank = Math.min(...rs.map((r) => r.rank ?? Infinity))
    return [
      {
        name,
        slug,
        people: count((r) => isFinal(r) && r.competition_name === name),
        entries: rs.length,
        wins: rs.filter(isWin).length,
        best: Number.isFinite(rank)
          ? {
              rank,
              results: rs
                .filter((r) => r.rank === rank)
                .toSorted(compareResults),
            }
          : null,
      },
    ]
  })

  const finalYears = finals.map((r) => r.year)
  const firstYear = Math.min(...finalYears)
  const years = finals.length
    ? Array.from(
        { length: Math.max(...finalYears) - firstYear + 1 },
        (_, i) => {
          const rs = finals.filter((r) => r.year === firstYear + i)
          return {
            year: firstYear + i,
            entries: rs.length,
            wins: rs.filter(isWin).length,
          }
        }
      )
    : []

  const m1Best = each.flatMap(
    (p) => p.results.find((r) => r.competition_name === M1)?.stage ?? []
  )
  const label = (id: string) => graph.nodes.get(id)?.label ?? id

  return {
    finalists: count(isFinal),
    entries: finals.length,
    wins: finals.filter(isWin).length,
    champions: count(isWin),
    competitions,
    years,
    m1Stages: [...Map.groupBy(m1Best, (s) => s)]
      .toSorted(([a], [b]) => stageRank(b) - stageRank(a))
      .map(([stage, xs]) => ({ stage, people: xs.length })),
    records: each
      .map((p) => ({
        id: p.id,
        best: p.results[0],
        finals: p.results.filter(isFinal).length,
        wins: p.results.filter(isWin).length,
      }))
      .toSorted(
        (a, b) =>
          stageRank(b.best.stage) - stageRank(a.best.stage) ||
          (a.best.rank ?? Infinity) - (b.best.rank ?? Infinity) ||
          b.wins - a.wins ||
          b.finals - a.finals ||
          b.best.year - a.best.year ||
          label(a.id).localeCompare(label(b.id), "ja")
      ),
  }
}
