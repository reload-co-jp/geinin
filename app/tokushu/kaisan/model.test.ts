import { expect, test } from "vitest"
import {
  byYear,
  comebacks,
  ended,
  finalists,
  restarts,
  thisYear,
  upcoming,
  YEAR,
} from "./model"

const names = (xs: { name: string }[]) => xs.map((x) => x.name)

test("解散した組を新しい順に、重複なく並べる", () => {
  expect(byYear.map(([y]) => y)).toEqual(
    byYear.map(([y]) => y).toSorted((a, b) => b - a)
  )
  expect(new Set(ended.map((e) => e.id)).size).toBe(ended.length)
  expect(thisYear.every((e) => e.to === YEAR)).toBe(true)
  expect(names(thisYear)).toContain("Gパンパンダ")
})

test("翌年の解散を発表した組は、解散済みに含めない", () => {
  expect(names(upcoming)).toContain("侍スライス")
  expect(names(ended)).not.toContain("侍スライス")
})

test("解散日が年までしか分からない組は発表日を出す", () => {
  expect(thisYear.find((e) => e.name === "シリアル")?.date).toBe(
    "2026年10月25日発表"
  )
})

test("決勝進出回数の最多は和牛", () => {
  expect(finalists[0]).toMatchObject({ name: "和牛", value: 8 })
})

test("解散より前からの掛け持ちは、解散後の新しい組に数えない", () => {
  // ロボドカーンの結成は、怪奇！YesどんぐりRPG の解散より前の2024年
  expect(names(restarts)).not.toContain("ロボドカーン")
  expect(names(restarts)).toContain("GAG")
})

test("解散後の組で決勝に進んだ記録には、解散より前の成績を含めない", () => {
  const saru = comebacks.find((r) => r.name === "サルゴリラ")
  expect(saru?.finals).toBe("キングオブコント 2023年優勝")
  expect(
    comebacks.find((r) => r.name === "しんみ")?.people.map((p) => p.old.name)
  ).toEqual(["トンツカタン"])
})
