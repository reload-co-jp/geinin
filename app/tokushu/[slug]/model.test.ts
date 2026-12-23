import { expect, test } from "vitest"
import { rankingBySlug } from "@/app/ranking/shared"
import { articles, longestRun, top } from "./model"

test("連続記録は開催のない年をまたいで数え、欠けた大会で途切れる", () => {
  const held = [2009, 2010, 2015, 2016, 2017]
  expect(longestRun(held, new Set([2009, 2010, 2015, 2017]))).toEqual([
    2009, 2010, 2015,
  ])
  expect(longestRun(held, new Set())).toEqual([])
})

test("上位の打ち切りで同順位を分けない", () => {
  const rows = [3, 2, 2, 1].map((value, i) => ({
    rank: 1,
    id: `${i}`,
    name: "",
    photo: null,
    value,
    detail: "",
  }))
  expect(top(rows, 2)).toHaveLength(3)
})

test("記事の回数はランキングと一致する", () => {
  expect(articles.map((a) => a.slug)).toEqual([
    "m1-semifinals",
    "kok-semifinals",
  ])
  for (const a of articles)
    expect(a.counts).toEqual(rankingBySlug.get(`semifinals-${a.race}`)!.rows)
})

test("開催のあった全年に優勝者と決勝進出者がいる", () => {
  for (const a of articles)
    for (const y of a.years) {
      expect(y.champion, `${a.short}${y.year}`).toBeTruthy()
      expect(y.final).toBeGreaterThanOrEqual(8)
      expect(y.semi).toBeGreaterThan(y.final)
    }
})

test("決勝に進んだ組を決勝未進出に載せない", () => {
  // 犬の心は2014年、我が家は決勝経験なし
  const kok = articles.find((a) => a.race === "kok")!
  const names = kok.noFinal.map((r) => r.name)
  expect(names).not.toContain("犬の心")
  expect(names).toContain("我が家")
})
