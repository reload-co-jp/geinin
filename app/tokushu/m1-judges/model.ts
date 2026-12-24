import { ranked, type RankRow } from "@/app/ranking/shared"
import { db, graph, groupsOfPerson, resultsOf } from "@/lib/db"
import { rankLabel } from "@/lib/graph"
import { M1 } from "@/lib/m1"
import { judgeIds, judgesByYear } from "./data"

export const HREF = "/tokushu/m1-judges/"
export const LATEST = judgesByYear.at(-1)![0]
export const TITLE = `M-1グランプリ歴代審査員一覧｜2001〜${LATEST}年の全審査員と担当回数`

export const label = (name: string) => {
  const id = judgeIds[name]
  if (!id) return ""
  const groups = (groupsOfPerson.get(id.slice(2)) ?? [])
    .filter((m) => m.status === "current")
    .flatMap((m) => {
      const g = graph.nodes.get(`g:${m.group_id}`)
      return g ? [g.label] : []
    })
  return groups[0] ?? ""
}

// 「2016〜2021年・2023年」のように、続く年をまとめる。開催のない年（2011〜2014年）は途切れとしない
const held = judgesByYear.map(([y]) => y)
export const spans = (years: number[]) => {
  const out: number[][] = []
  for (const y of years) {
    const last = out.at(-1)
    if (last && held.indexOf(y) === held.indexOf(last.at(-1)!) + 1) last.push(y)
    else out.push([y])
  }
  return out
    .map((s) => (s.length > 1 ? `${s[0]}〜${s.at(-1)}年` : `${s[0]}年`))
    .join("、")
}

const yearsOf = new Map<string, number[]>()
for (const [y, names] of judgesByYear)
  for (const n of names) yearsOf.set(n, [...(yearsOf.get(n) ?? []), y])

export const counts: RankRow[] = ranked(
  [...yearsOf].map(([name, years]) => ({
    id: judgeIds[name] ?? `x:${name}`,
    name,
    photo: graph.nodes.get(judgeIds[name])?.photo ?? null,
    value: years.length,
    detail: [label(name), spans(years)].filter(Boolean).join(" / "),
  }))
)

// 年ごとの審査員・初めて務めた人・優勝者
const champions = new Map(
  db.competitionResults
    .filter(
      (r) => r.competition_name === M1 && r.stage === "決勝" && r.rank === 1
    )
    .map((r) => [r.year, r.entrant_id])
)
export const editions = judgesByYear
  .map(([year, names]) => ({
    year,
    judges: names.map((name) => ({
      name,
      id: judgeIds[name] ?? null,
      first: yearsOf.get(name)![0] === year,
    })),
    champion: champions.get(year) ?? null,
  }))
  .toReversed()

// M-1 の決勝に出場した経験のある審査員と、その最高成績
export const former = counts
  .flatMap((c) => {
    if (c.id.startsWith("x:")) return []
    const finals = resultsOf(c.id)
      .filter((r) => r.competition_name === M1 && r.stage === "決勝")
      .toSorted((a, b) => (a.rank ?? 99) - (b.rank ?? 99) || a.year - b.year)
    if (!finals.length) return []
    const best = finals[0]
    return [
      {
        ...c,
        won: best.rank === 1,
        best: `${label(c.name)} ${best.year}年${rankLabel(best.rank) || "決勝進出"}`,
        finals: new Set(finals.map((r) => r.year)).size,
      },
    ]
  })
  .toSorted((a, b) => Number(b.won) - Number(a.won) || b.value - a.value)
export const winners = former.filter((f) => f.won)
