import { expect, test } from "vitest"
import { combinations, pairTotal, total, typeOf, types } from "./model"

test("全員がちょうど1つの血液型に入る", () => {
  expect(types.map((t) => t.type)).toEqual(["A", "B", "O", "AB"])
  const ids = types.flatMap((t) => t.members.map((m) => m.id))
  expect(ids.length).toBe(total)
  expect(new Set(ids).size).toBe(total)
  expect(total).toBeGreaterThan(1000)
})

test("コンビの組み合わせは、2人とも血液型の分かる組を1回ずつ数える", () => {
  expect(combinations.reduce((n, c) => n + c.groups.length, 0)).toBe(pairTotal)
  for (const c of combinations)
    for (const g of c.groups) expect(g.members).toHaveLength(2)
})

test("芸人から血液型を引ける", () => {
  const a = types[0]
  expect(typeOf(a.members[0].id)).toBe(a)
  expect(typeOf("p:nobody")).toBeNull()
})
