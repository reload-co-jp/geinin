import { expect, test } from "vitest"
import { resolve } from "@/app/tokushu/feature"
import { finalists, schedule } from "./data"
import {
  champions,
  contenders,
  firstFinalHopes,
  lastFinal,
  seeds,
} from "./model"

test("前回の決勝と歴代優勝者は登録データから出る", () => {
  expect(champions[0]).toMatchObject({ year: 2026, name: "今井らいぱち" })
  expect(lastFinal[0].name).toBe("今井らいぱち")
  // 2003年は開催なし
  expect(champions).toHaveLength(24)
})

test("優勝候補に歴代の優勝者を含めず、点数は成績と合う", () => {
  const won = new Set(champions.map((c) => c.id))
  expect(contenders.some((c) => won.has(c.id))).toBe(false)
  // ルシファー吉岡は2024〜2026年の3大会連続で決勝
  expect(contenders.find((c) => c.name === "ルシファー吉岡")?.value).toBe(6)
  expect(firstFinalHopes.every((s) => s.finals === 0)).toBe(true)
  expect(new Set(seeds.map((s) => s.id)).size).toBe(seeds.length)
})

test("日程は5つの回戦がそろい、決勝進出者の id は登録済み", () => {
  expect(schedule.map((r) => r.round)).toEqual([
    "1回戦",
    "2回戦",
    "準々決勝",
    "準決勝",
    "決勝",
  ])
  for (const f of finalists) expect(resolve(f).name).toBeTruthy()
})
