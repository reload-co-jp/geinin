import { expect, test } from "vitest"
import { db, graph, groupById } from "@/lib/db"
import { finalists } from "./data"
import {
  awardScore,
  champions,
  estimate,
  finalsScore,
  historyStats,
  REVIVAL_SHARE,
  semiCount,
  timeline,
} from "./model"

const rs = db.competitionResults
const r = (
  year: number,
  stage: "決勝" | "準決勝",
  rank: number | null = null,
  entrant_id = "g:a"
) => ({ competition_name: "M-1グランプリ", year, entrant_id, stage, rank })

test("特集の9組はすべて2026年の決勝進出として登録済み", () => {
  const ids = new Set(
    rs
      .filter(
        (x) =>
          x.competition_name === "M-1グランプリ" &&
          x.year === 2026 &&
          x.stage === "決勝"
      )
      .map((x) => x.entrant_id)
  )
  expect(finalists).toHaveLength(9)
  for (const f of finalists) {
    expect(ids.has(f.nodeId)).toBe(true)
    expect(graph.nodes.get(f.nodeId)?.label).toBe(f.name)
  }
})

test("決勝の実績は新しい年・上の順位ほど重い", () => {
  expect(finalsScore([r(2025, "決勝", 1)], "g:a")).toBeCloseTo(1)
  expect(finalsScore([r(2024, "決勝", 1)], "g:a")).toBeCloseTo(0.8)
  expect(finalsScore([r(2025, "決勝", 10)], "g:a")).toBeCloseTo(0.1)
  // その年以降の記録と順位なしは数えない
  expect(finalsScore([r(2026, "決勝", 1), r(2025, "決勝")], "g:a")).toBe(0)
})

test("予選の安定度は直近5大会の準決勝以上の年数", () => {
  const xs = [
    r(2020, "準決勝"),
    r(2021, "準決勝"),
    r(2023, "決勝", 3),
    r(2023, "準決勝"),
  ]
  expect(semiCount(xs, "g:a")).toBe(2)
})

test("他の賞レースは前のコンビの記録を半分に数える", () => {
  expect(
    awardScore([
      { year: 2026, race: "x", label: "", result: "優勝" },
      { year: 2019, race: "y", label: "", result: "決勝", prev: "z" },
    ])
  ).toBe(3.5)
  expect(
    awardScore([{ year: 2025, race: "x", label: "", result: "優勝" }], 2026)
  ).toBe(0)
})

test("確率は9組と敗者復活の枠で合計100%になり、降順に並ぶ", () => {
  const es = estimate(rs, finalists)
  const sum = es.reduce((s, e) => s + e.prob, 0) + REVIVAL_SHARE
  expect(sum).toBeCloseTo(1)
  expect(es.map((e) => e.prob)).toEqual(
    es.map((e) => e.prob).toSorted((a, b) => b - a)
  )
  // 本文の「本命」「対抗」の書き分けはこの並びが前提
  expect(es[0].nodeId).toBe("g:shinkujessica")
  expect(es[1].nodeId).toBe("g:y7235")
  // 差を数倍にとどめる
  expect(es[0].prob / es.at(-1)!.prob).toBeLessThan(5)
})

test("年表は年ごとにいちばん先の回戦を出す", () => {
  const cells = timeline(rs, "g:yarlens", [2022, 2023])
  expect(cells[0].stage).toBe("準決勝")
  expect(cells[1]).toEqual({ year: 2023, stage: "決勝", rank: 2 })
})

test("本文の歴代データの記述と登録データが合う", () => {
  const fy = (id: string) =>
    Number(
      String(groupById.get(id.slice(2))?.formation_date ?? "").slice(0, 4)
    ) || null
  // 本文は決勝の前に書いたもの。2026年の結果は含めない
  const prior = rs.filter((r) => r.year < 2026)
  const cs = champions(prior, fy)
  // 敗者復活の確率の根拠（2002〜2025年の20大会）
  expect(cs.filter((c) => c.year >= 2002 && c.year <= 2025)).toHaveLength(20)
  // 決勝5回以上で優勝したのは笑い飯だけ
  expect(cs.filter((c) => c.priorFinals >= 4).map((c) => c.year)).toEqual([
    2010,
  ])
  // 結成からの年数がいちばん短い王者は4年（2003年フットボールアワー）
  expect(Math.min(...cs.map((c) => c.yearsSinceFormed ?? 99))).toBe(4)
  const h = historyStats(prior)
  expect(h.years).toBe(11)
  expect(h.groups.first.wins).toBe(6)
})

test("OGP画像（opengraph-image.png）に焼き込んだ上位3組の数字が試算と合う", () => {
  // 試算やデータを変えたら画像も作り直す
  const top = estimate(rs, finalists)
    .slice(0, 3)
    .map((e) => [e.nodeId, (e.prob * 100).toFixed(1)])
  expect(top).toEqual([
    ["g:shinkujessica", "17.5"],
    ["g:y7235", "16.6"],
    ["g:yarlens", "14.6"],
  ])
})
