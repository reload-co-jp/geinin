import { expect, test } from "vitest"
import { absent, actOf, after, finished, next, semifinalists } from "./model"
import { db } from "@/lib/db"

const names = (as: { name: string }[]) => as.map((a) => a.name)

test("2012年結成の組が2027年のラストイヤーに入る", () => {
  expect(names(next)).toEqual(
    expect.arrayContaining(["真空ジェシカ", "ミキ", "華山", "コットン"])
  )
  for (const a of [...next, ...absent])
    expect([a.formed, a.lastYear], a.name).toEqual([2012, 2027])
})

test("結成年は M-1 公式の登録を優先する", () => {
  // 当サイトの登録は2012年だが、M-1 公式では2011年・2024年結成
  expect(names(next)).not.toContain("チュランペット")
  expect(names(next)).not.toContain("タングステン")
  expect(names(finished)).toContain("チュランペット")
})

test("2026年の出場の有無で分け、解散した組は載せない", () => {
  expect(next.every((a) => a.latest)).toBe(true)
  expect(absent.every((a) => !a.latest)).toBe(true)
  const gone = new Set(
    db.groups.filter((g) => g.dissolution_date).map((g) => `g:${g.id}`)
  )
  for (const a of [...next, ...absent, ...finished, ...after])
    expect(gone.has(a.id), a.name).toBe(false)
})

test("早見表は2026年の準決勝以上の組をラストイヤーの近い順に並べる", () => {
  const years = semifinalists.map((a) => a.lastYear)
  expect(years).toEqual(years.toSorted((a, b) => a - b))
  expect(Math.min(...years)).toBeGreaterThanOrEqual(2026)
  expect(names(semifinalists)).toContain("豪快キャプテン")
})

test("記事に載っている組だけ引ける", () => {
  expect(actOf("g:shinkujessica")?.lastYear).toBe(2027)
  expect(actOf("g:nobody")).toBeNull()
})
