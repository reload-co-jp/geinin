import { agencyName, graph, resultsOf } from "@/lib/db"
import type { CompetitionResult } from "@/lib/types"
import { acts, history } from "./data"

export const HREF = "/tokushu/omoshiroso-2027/"
export const TITLE =
  "おもしろ荘2027 出演者12組と優勝予想｜放送日時・歴代優勝者まとめ"

const SHORT: Record<string, string> = {
  "M-1グランプリ": "M-1",
  "R-1グランプリ": "R-1",
}
const STAGES = ["1回戦", "2回戦", "3回戦", "準々決勝", "準決勝", "決勝"]

// 大会ごとの最高成績と、そこまで進んだ年
export const best = (results: CompetitionResult[]) =>
  [...Map.groupBy(results, (r) => r.competition_name)]
    .map(([c, rs]) => {
      const top = Math.max(...rs.map((r) => STAGES.indexOf(r.stage)))
      const years = new Set(
        rs.filter((r) => STAGES.indexOf(r.stage) === top).map((r) => r.year)
      )
      return `${SHORT[c] ?? c} ${STAGES[top]}（${[...years].toSorted((a, b) => a - b).join("・")}年）`
    })
    .join(" / ")

export const cast = acts.map((a) => {
  const node = a.nodeId ? graph.nodes.get(a.nodeId) : undefined
  return {
    ...a,
    photo: node?.photo ?? null,
    agency: agencyName(node?.agencyId ?? null) ?? null,
    best: a.nodeId ? best(resultsOf(a.nodeId)) : "",
  }
})
export type Cast = (typeof cast)[number]

const MARKS = ["本命", "対抗", "単穴", "大穴"]
export const picks = cast
  .filter((c) => c.mark)
  .toSorted((a, b) => MARKS.indexOf(a.mark!) - MARKS.indexOf(b.mark!))

export const kinds = [...Map.groupBy(history, (h) => h.kind)]
  .map(([kind, hs]) => ({ kind, count: hs.length }))
  .toSorted((a, b) => b.count - a.count)

export const yoshimoto = cast.filter((c) => c.agency === "吉本興業")
