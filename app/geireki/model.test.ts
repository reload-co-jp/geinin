import { expect, test } from "vitest"
import { bands, careers, careerYear, thisYear } from "./model"

test("デビューした年を1年目と数える", () => {
  expect(careerYear(2026, 2026)).toBe(1)
  expect(careerYear(2017, 2026)).toBe(10)
})

test("今年までのデビュー年が、10年ごとの区切りに1回ずつ入る", () => {
  const rows = bands.flatMap((b) => {
    for (const r of b.rows) {
      expect(r.year).toBeGreaterThanOrEqual(b.from)
      expect(r.year).toBeLessThanOrEqual(b.to)
    }
    return b.rows
  })
  expect(rows).toHaveLength(careers.length)
  expect(careers.length).toBeGreaterThan(30)
  expect(careers.every((c) => c.debut <= thisYear && c.people.length)).toBe(
    true
  )
})
