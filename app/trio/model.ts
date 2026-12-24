// トリオ芸人の一覧。いまのメンバーが3人の、解散していない組
import {
  agencyName,
  db,
  graph,
  membersOfGroup,
  personById,
  resultsOf,
} from "@/lib/db"
import { rankLabel } from "@/lib/graph"
import type { CompetitionResult } from "@/lib/types"

export const HREF = "/trio/"

const STAGES = ["1回戦", "2回戦", "3回戦", "準々決勝", "準決勝", "決勝"]
const stageOf = (r: CompetitionResult) => STAGES.indexOf(r.stage)

// 大会ごとの決勝の内訳（「キングオブコント 優勝（2018年）」など）
const finalsText = (rs: CompetitionResult[]) =>
  rs
    .toSorted((a, b) => (a.rank ?? 99) - (b.rank ?? 99) || b.year - a.year)
    .map((r) => `${r.competition_name}${r.year} ${rankLabel(r.rank) || "決勝"}`)
    .join("、")

const isActive = (g: (typeof db.groups)[number]) =>
  !g.dissolution_date && g.activity_status !== "disbanded"
const currentOf = (id: string) =>
  (membersOfGroup.get(id) ?? [])
    .filter((m) => m.status === "current")
    .flatMap((m) => personById.get(m.person_id) ?? [])

export const trios = db.groups
  .filter((g) => g.group_type === "trio" && isActive(g))
  .flatMap((g) => {
    const members = currentOf(g.id)
    if (members.length !== 3) return []
    const id = `g:${g.id}`
    const results = resultsOf(id)
    const finals = results.filter((r) => r.stage === "決勝")
    // 決勝に進んでいない組は、一番先まで進んだ予選を出す
    const best = results.toSorted(
      (a, b) => stageOf(b) - stageOf(a) || b.year - a.year
    )[0]
    return [
      {
        id,
        name: graph.nodes.get(id)?.label ?? g.name,
        photo: graph.nodes.get(id)?.photo ?? null,
        agencyId: g.agency_id,
        agency: agencyName(g.agency_id) ?? "フリー・所属不明",
        formed: g.formation_date ? Number(g.formation_date.slice(0, 4)) : null,
        members: members.map((m) => m.name),
        finals: finals.length,
        wins: finals.filter((r) => r.rank === 1).length,
        record: finals.length
          ? finalsText(finals)
          : best
            ? `${best.competition_name}${best.year} ${best.stage}`
            : "",
        level: best ? stageOf(best) : -1,
      },
    ]
  })
  .toSorted(
    (a, b) =>
      b.wins - a.wins ||
      b.finals - a.finals ||
      b.level - a.level ||
      (a.formed ?? 9999) - (b.formed ?? 9999) ||
      a.name.localeCompare(b.name, "ja")
  )
export type Trio = (typeof trios)[number]

export const finalists = trios.filter((t) => t.finals > 0)
export const winners = trios.filter((t) => t.wins > 0)

// 事務所ごと。組数の多い順
export const byAgency = [...Map.groupBy(trios, (t) => t.agency)]
  .map(([agency, ts]) => ({ agency, id: ts[0].agencyId, trios: ts }))
  .toSorted((a, b) => b.trios.length - a.trios.length)

// 結成年の早い順
export const byYear = [
  ...Map.groupBy(
    trios.filter((t) => t.formed),
    (t) => t.formed!
  ),
].toSorted(([a], [b]) => a - b)

// 3人組で始まり、脱退でいまは2人になった組
export const nowPairs = db.groups
  .filter((g) => g.group_type === "trio" && isActive(g))
  .flatMap((g) => {
    const members = currentOf(g.id)
    return members.length === 2
      ? [
          {
            id: `g:${g.id}`,
            name: g.name,
            members: members.map((m) => m.name),
          },
        ]
      : []
  })
