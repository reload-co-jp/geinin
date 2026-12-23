// M-1・キングオブコント・R-1 の決勝に進んだことがない、戦績上位の出場者（特集記事）
import {
  node,
  ranked,
  SEMI_PERIOD,
  semiEntries,
  type SemiEntry,
} from "@/app/ranking/shared"
import { db, graph } from "@/lib/db"
import { SAME_ENTRANT } from "@/lib/semifinals"

export const HREF = "/tokushu/no-finals/"
export const TITLE =
  "決勝未進出の実力者まとめ｜M-1・キングオブコント・R-1の準決勝常連"
const MAJORS = [...new Set(semiEntries.map((e) => e.competition_name))]
const SHORT: Record<string, string> = {
  "M-1グランプリ": "M-1",
  "R-1グランプリ": "R-1",
}
const short = (c: string) => SHORT[c] ?? c
const same = (id: string) => SAME_ENTRANT[id] ?? id

// 「最近」とみなす年数（最新の開催年を含む）
export const RECENT_FROM = SEMI_PERIOD.to - 4
export const PERIOD = SEMI_PERIOD

const finalEntries = Map.groupBy(
  semiEntries.filter((e) => e.final),
  (e) => e.id
)
const groupsOf = Map.groupBy(db.memberships, (m) => `p:${m.person_id}`)
const peopleOf = Map.groupBy(db.memberships, (m) => `g:${m.group_id}`)

// グループが最後に3大会の決勝へ進んだ後に加入したメンバー。グループの決勝経験は本人のものではない
const JOINED_AFTER_FINALS = new Set([
  "y7160 plan9", // きょうくん（チョップリン西野、2020年加入）
  "y7161 plan9", // コヴァンサン（チョップリン小林、2020年加入）
  "y7162 plan9", // 爆ノ介（カバと爆ノ介として2016年まで活動した後に加入）
  "y2835 y402", // 安田ファニー（コマンダンテ安田、2023年の解散後に加入）
])

// 同じ人が出ている別の名義。本人・メンバーの個人名義と、所属した（元を含む）コンビ
export const otherNames = (id: string) => {
  const people = id.startsWith("p:")
    ? [id]
    : (peopleOf.get(id) ?? []).map((m) => `p:${m.person_id}`)
  const all = people.flatMap((p) => [
    p,
    ...(groupsOf.get(p) ?? [])
      .filter((m) => !JOINED_AFTER_FINALS.has(`${m.person_id} ${m.group_id}`))
      .map((m) => `g:${m.group_id}`),
  ])
  return [...new Set(all.map(same))].filter((x) => x !== same(id))
}

// 「大会 年・年」を大会ごとに並べる
const byRace = (es: SemiEntry[]) =>
  MAJORS.flatMap((c) => {
    const years = es
      .filter((e) => e.competition_name === c)
      .map((e) => e.year)
      .toSorted((a, b) => a - b)
    return years.length ? [`${short(c)} ${years.join("・")}`] : []
  }).join(" / ")

const acts = [...Map.groupBy(semiEntries, (e) => e.id)]
  .filter(([id]) => !finalEntries.has(id))
  .map(([id, es]) => ({
    id,
    es,
    // 別の名義では決勝に進んでいる
    elsewhere: otherNames(id).filter((x) => finalEntries.has(x)),
  }))
const never = acts.filter((a) => !a.elsewhere.length)
const row = (id: string, es: SemiEntry[]) => ({
  ...node(id),
  value: es.length,
  detail: byRace(es),
})

export const counts = ranked(never.map((a) => row(a.id, a.es)))
// 直近5年に絞った回数
export const recent = ranked(
  never.flatMap((a) => {
    const es = a.es.filter((e) => e.year >= RECENT_FROM)
    return es.length ? [row(a.id, es)] : []
  })
)
const rankLabel = (rank: number | null) =>
  rank === 1 ? " 優勝" : rank === 2 ? " 準優勝" : rank ? ` ${rank}位` : " 決勝"

// 3大会以外の大会で優勝か準優勝をした出場者。3大会の準決勝に進んでいなくても載せる
export const winners = ranked(
  [
    ...Map.groupBy(
      db.competitionResults.filter(
        (r) => !MAJORS.includes(r.competition_name) && r.stage === "決勝"
      ),
      (r) => same(r.entrant_id)
    ),
  ]
    .filter(
      ([id, rs]) =>
        rs.some((r) => r.rank && r.rank <= 2) &&
        !finalEntries.has(id) &&
        !otherNames(id).some((x) => finalEntries.has(x))
    )
    .map(([id, rs]) => ({
      ...node(id),
      value: rs.length,
      detail: rs
        .toSorted((a, b) => a.year - b.year)
        .map((r) => `${r.competition_name}${r.year}${rankLabel(r.rank)}`)
        .join(" / "),
    }))
)

// コンビ・グループでは未進出だが、メンバーが別の名義で決勝に進んでいる
export const elsewhere = ranked(
  acts
    .filter((a) => a.id.startsWith("g:") && a.elsewhere.length)
    .map((a) => ({
      ...node(a.id),
      value: a.es.length,
      detail: `決勝経験: ${a.elsewhere
        .map(
          (x) =>
            `${graph.nodes.get(x)?.label ?? x}（${byRace(finalEntries.get(x)!)}）`
        )
        .join("、")}`,
    }))
)
