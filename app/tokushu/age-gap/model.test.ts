import { expect, test } from "vitest"
import {
  classmates,
  distribution,
  finalists,
  gaps,
  pairs,
  sameBirthday,
  schoolYear,
  yearsBetween,
} from "./model"

test("年齢差は誕生日で数えた満年数", () => {
  expect(yearsBetween("1980-04-01", "1990-03-31")).toBe(9)
  expect(yearsBetween("1980-04-01", "1990-04-01")).toBe(10)
  // 錦鯉: 長谷川雅紀 1971年7月30日、渡辺隆 1978年4月15日
  expect(pairs.find((p) => p.name === "錦鯉")?.years).toBe(6)
})

test("誤った生年月日の組を載せない", () => {
  expect(gaps[0].value).toBeLessThan(60)
  // 公式プロフィールの生年が「0002年」の人は、M-1 公式の生年月日で計算する
  expect(pairs.find((p) => p.name === "えびようび")?.years).toBe(11)
  expect(pairs.length).toBeGreaterThan(2000)
})

test("4月1日生まれは前の学年に入る", () => {
  expect(schoolYear("1990-04-01")).toBe(1989)
  expect(schoolYear("1990-04-02")).toBe(1990)
})

test("分布は全組を1回ずつ数え、生年月日が同じ組は同学年に入る", () => {
  expect(distribution.reduce((n, d) => n + d.values[0], 0)).toBe(pairs.length)
  for (const p of sameBirthday) expect(classmates).toContain(p)
  expect(finalists.every((p) => p.finals > 0)).toBe(true)
})
