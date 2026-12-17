import { describe, expect, test } from "vitest"
import { PREFECTURES } from "@/lib/prefectures"
import { prefectures, regions } from "./shared"

describe("出身地別一覧", () => {
  test("都道府県は北から並び、どの県にも1人以上いる", () => {
    const order = PREFECTURES.map((p) => p.slug)
    const slugs = prefectures.map((p) => p.slug)
    expect(slugs).toEqual(order.filter((s) => slugs.includes(s)))
    expect(prefectures.every((p) => p.people.length > 0)).toBe(true)
  })

  test("各県の芸人の出身地はその県", () => {
    for (const p of prefectures)
      for (const e of p.people) expect(e.birthplace).toBe(p.name)
  })

  test("同じ県に同名は1人だけ", () => {
    for (const p of prefectures) {
      const names = p.people.map((e) => e.label)
      expect(new Set(names).size).toBe(names.length)
    }
  })

  test("地方ごとのまとめに全都道府県が入る", () => {
    expect(regions.flatMap(([, ps]) => ps)).toEqual(prefectures)
  })
})
