// 脱退したメンバーと、その後も続いた組（特集記事）。元データは data/departures.json
import { departures, db, groupById } from "@/lib/db"
import type { CompetitionResult, Source } from "@/lib/types"

export const HREF = "/tokushu/dattai/"
export const TITLE =
  "脱退したお笑い芸人まとめ｜2026年の脱退メンバーと、残った組のその後"
export const YEAR = 2026
// ここより新しい脱退は、経緯も添えて1件ずつ紹介する
const RECENT_FROM = 2023

const label = (d: string) => {
  const [y, m, day] = d.split("-").map(Number)
  return `${y}年${m ? `${m}月` : ""}${day ? `${day}日` : ""}`
}
const sourceById = new Map(db.sources.map((s) => [s.id, s]))

export type Left = {
  key: string
  // 登録のある芸人だけ詳細ページにリンクする
  id: string | null
  name: string
  group: { id: string; name: string }
  // 離れた当時の組の名前（今と違うときだけ）
  oldName: string | null
  year: number | null
  date: string
  note: string
  sources: Source[]
}

export const left: Left[] = departures.departures
  .toSorted((a, b) => (b.to ?? "").localeCompare(a.to ?? ""))
  .map((d) => ({
    key: `${d.group} ${d.name}`,
    id: d.person ? `p:${d.person}` : null,
    name: d.name,
    group: { id: `g:${d.group}`, name: groupById.get(d.group)!.name },
    oldName: d.group_name ?? null,
    year: d.to ? Number(d.to.slice(0, 4)) : null,
    date: d.to ? label(d.to) : "結成初期",
    note: d.note,
    sources: [d.source, ...(d.more ?? [])].map((id) => sourceById.get(id)!),
  }))

export const thisYear = left.filter((l) => l.year === YEAR)
export const recent = left.filter(
  (l) => l.year && l.year >= RECENT_FROM && l.year < YEAR
)
export const older = left.filter((l) => !l.year || l.year < RECENT_FROM)
export const groupCount = new Set(left.map((l) => l.group.id)).size
export const FIRST_YEAR = Math.min(...left.flatMap((l) => l.year ?? []))

const finalsOf = Map.groupBy(
  db.competitionResults.filter((r) => r.stage === "決勝"),
  (r) => r.entrant_id
)
// 脱退した年のうちに、脱退より後の決勝へ進んだもの。結果は年までしか分からないので個別に確かめる
const SAME_YEAR = new Set([
  "g:watanabe-4000007 2023", // 超新塾（2月に脱退、THE SECOND は5月）
])
const rankLabel = (rank: number | null) =>
  rank === 1 ? "優勝" : rank === 2 ? "準優勝" : rank ? `${rank}位` : "決勝"
const finalsText = (results: CompetitionResult[]) =>
  [...Map.groupBy(results, (r) => r.competition_name)]
    .map(
      ([c, rs]) =>
        `${c} ${rs
          .toSorted((a, b) => a.year - b.year)
          .map((r) => `${r.year}年${rankLabel(r.rank)}`)
          .join("・")}`
    )
    .join(" / ")

// メンバーが抜けた後に賞レースの決勝へ進んだ組。最高順位の高い順。
// 何人も抜けている組は、最後に抜けた人より後の決勝だけを数える
export const comebacks = [...Map.groupBy(left, (l) => l.group.id)]
  .flatMap(([id, ls]) => {
    // left は新しい順なので先頭が最後に抜けた人
    const [last] = ls
    const rs = (finalsOf.get(id) ?? []).filter(
      (r) => r.year > (last.year ?? 0) || SAME_YEAR.has(`${id} ${r.year}`)
    )
    return rs.length
      ? [
          {
            ...last,
            finals: finalsText(rs),
            best: Math.min(...rs.map((r) => r.rank ?? 99)),
            latest: Math.max(...rs.map((r) => r.year)),
          },
        ]
      : []
  })
  .toSorted((a, b) => a.best - b.best || b.latest - a.latest)
