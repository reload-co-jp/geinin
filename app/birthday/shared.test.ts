import { expect, test } from "vitest"
import {
  birthdayHref,
  days,
  findDay,
  months,
  sameDayGroups,
  total,
} from "./shared"

test("366日すべてに芸人がいて、全員を1回ずつ載せる", () => {
  expect(days.length).toBe(366)
  expect(months.map(([m]) => m)).toEqual([
    1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12,
  ])
  const ids = days.flatMap((d) => d.people.map((p) => p.id))
  expect(ids.length).toBe(total)
  expect(new Set(ids).size).toBe(total)
})

test("日付ごとに、その日が誕生日の芸人だけを載せる", () => {
  for (const d of days)
    for (const p of d.people) expect(p.birth.slice(5), p.label).toBe(d.day)
  expect(findDay("02-29")!.people.length).toBeGreaterThan(0)
})

test("芸人ページから誕生日のページへたどれる", () => {
  const p = findDay("12-24")!.people[0]
  expect(birthdayHref(p.id)).toBe("/birthday/12-24/")
  expect(birthdayHref("p:nobody")).toBeNull()
})

test("双子のコンビは誕生日が同じ組に入る", () => {
  const names = days.flatMap((d) => sameDayGroups(d).map((g) => g.name))
  expect(names).toEqual(expect.arrayContaining(["吉田たち", "ダイタク"]))
})
