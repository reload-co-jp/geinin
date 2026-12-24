import { expect, test } from "vitest"
import {
  byCm,
  distribution,
  gaps,
  pairs,
  placeOf,
  short,
  tall,
  talents,
} from "./model"

test("身長は公式プロフィールの値で、人として妥当な範囲にある", () => {
  expect(talents.length).toBeGreaterThan(1000)
  for (const t of talents) {
    expect(t.height, t.name).toBeGreaterThanOrEqual(120)
    expect(t.height, t.name).toBeLessThanOrEqual(210)
  }
  expect(talents.some((t) => t.name === "若井はんじ・けんじ")).toBe(false)
})

test("高い順・低い順に並び、同じ値は同順位になる", () => {
  for (const [rows, dir] of [
    [tall, -1],
    [short, 1],
  ] as const)
    rows.forEach((r, i) => {
      if (!i) return expect(r.rank).toBe(1)
      const prev = rows[i - 1]
      expect((r.value - prev.value) * dir).toBeGreaterThanOrEqual(0)
      expect(r.rank).toBe(r.value === prev.value ? prev.rank : i + 1)
    })
})

test("身長差は2人の身長から計算する", () => {
  const kamaitachi = pairs.find((p) => p.name === "かまいたち")
  expect(kamaitachi).toMatchObject({ gap: 19, average: 177.5 })
  expect(gaps[0].value).toBe(Math.max(...pairs.map((p) => p.gap)))
})

test("一覧と分布は全員を1回ずつ数える", () => {
  const sum = (ns: number[]) => ns.reduce((a, b) => a + b, 0)
  expect(sum(byCm.map(([, ts]) => ts.length))).toBe(talents.length)
  expect(sum(distribution.map((d) => d.values[0]))).toBe(talents.length)
})

test("芸人ページの順位は、高い順と低い順の上位になるほうを出す", () => {
  expect(placeOf(tall[0].id)).toMatchObject({ order: "高い順", place: 1 })
  expect(placeOf(short[0].id)).toMatchObject({ order: "低い順", place: 1 })
  expect(placeOf("p:nobody")).toBeNull()
})
