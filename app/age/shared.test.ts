import { describe, expect, test } from "vitest"
import { ageOf, decades, thisYear, years } from "./shared"

describe("年齢別一覧", () => {
  test("生まれ年は若い順で、1900年以降・今年以前", () => {
    const ys = years.map(([y]) => y)
    expect(ys).toEqual(ys.toSorted((a, b) => b - a))
    expect(ys.every((y) => y >= 1900 && y <= thisYear)).toBe(true)
  })

  test("各芸人の年齢は今年の誕生日時点の年齢か、その1つ下", () => {
    for (const [y, ps] of years)
      for (const p of ps) expect([ageOf(y), ageOf(y) - 1]).toContain(p.age)
  })

  test("年代は生まれ年の年齢で分かれる", () => {
    for (const [d, ys] of decades)
      for (const [y] of ys) expect(Math.floor(ageOf(y) / 10) * 10).toBe(d)
  })
})
