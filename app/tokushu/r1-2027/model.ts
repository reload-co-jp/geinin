import { ranked, semiEntries, type RankRow } from "@/app/ranking/shared"
import { agencyName, db, graph } from "@/lib/db"
import { rankLabel } from "@/lib/graph"

export const HREF = "/tokushu/r1-2027/"
export const YEAR = 2027
export const TITLE =
  "R-1グランプリ2027 日程・決勝はいつ？シード条件と優勝候補の注目芸人"
const R1 = "R-1グランプリ"

// 1回戦が免除されるのは、直近3大会の準々決勝進出者
export const SEED_YEARS = [2024, 2025, 2026]

const nameOf = (id: string) =>
  id.startsWith("x:") ? id.slice(2) : (graph.nodes.get(id)?.label ?? id)

const finals = db.competitionResults.filter(
  (r) => r.competition_name === R1 && r.stage === "決勝"
)
export const champions = finals
  .filter((r) => r.rank === 1)
  .toSorted((a, b) => b.year - a.year)
  .map((r) => ({
    year: r.year,
    id: r.entrant_id,
    name: nameOf(r.entrant_id),
    agency: agencyName(graph.nodes.get(r.entrant_id)?.agencyId ?? null) ?? "",
  }))

// 前回の決勝の順位
export const lastFinal = finals
  .filter((r) => r.year === YEAR - 1)
  .toSorted((a, b) => (a.rank ?? 99) - (b.rank ?? 99))
  .map((r) => ({
    rank: r.rank,
    id: r.entrant_id,
    name: nameOf(r.entrant_id),
  }))

const isChampion = new Set(champions.map((c) => c.id))

// 直近3大会で準決勝以上に進んだ人（準々決勝を通っているので、必ずシードの条件を満たす）
export const seeds = [
  ...Map.groupBy(
    semiEntries.filter(
      (r) => r.competition_name === R1 && SEED_YEARS.includes(r.year)
    ),
    (r) => r.id
  ),
].map(([id, rs]) => ({
  id,
  name: nameOf(id),
  photo: graph.nodes.get(id)?.photo ?? null,
  finals: rs.filter((r) => r.final).length,
  semis: rs.length,
  years: rs
    .toSorted((a, b) => a.year - b.year)
    .map((r) => {
      const rank = finals.find(
        (f) => f.entrant_id === id && f.year === r.year
      )?.rank
      return `${r.year}年 ${r.final ? (rankLabel(rank) === "優勝" ? "優勝" : `決勝${rankLabel(rank)}`) : "準決勝"}`
    })
    .join("、"),
  // 前回の順位。前回の決勝に出ていなければ null
  last: lastFinal.find((f) => f.id === id)?.rank ?? null,
}))

// 優勝候補の目安。直近3大会の決勝を2点、準決勝を1点として足す。歴代の優勝者は除く
export const POINTS = { final: 2, semi: 1 }
export const contenders: RankRow[] = ranked(
  seeds
    .filter((s) => !isChampion.has(s.id))
    .map((s) => ({
      id: s.id,
      name: s.name,
      photo: s.photo,
      value: s.finals * POINTS.final + (s.semis - s.finals) * POINTS.semi,
      detail: s.years,
    }))
).filter((r) => r.value >= 3)

// 決勝の経験がまだ無く、直近3大会で2回以上準決勝に進んだ人
const everFinal = new Set(finals.map((r) => r.entrant_id))
export const firstFinalHopes = seeds
  .filter((s) => !everFinal.has(s.id) && s.semis >= 2)
  .toSorted((a, b) => b.semis - a.semis || a.name.localeCompare(b.name, "ja"))
