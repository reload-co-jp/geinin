import { expect, test } from "vitest"
import { PREFECTURES, prefectureOf } from "./prefectures"

test("都道府県は47", () => {
  expect(PREFECTURES).toHaveLength(47)
  expect(new Set(PREFECTURES.map((p) => p.slug)).size).toBe(47)
})

test.each([
  ["大阪府堺市", "大阪府"],
  ["大阪", "大阪府"],
  ["[[兵庫県]][[尼崎市]]", "兵庫県"],
  ["{{JPN}} [[福岡県]]", "福岡県"],
  ["東京都", "東京都"],
  ["東京都江戸川区", "東京都"],
  ["京都市", "京都府"],
  ["北海道札幌市", "北海道"],
  ["東京都→大阪府", "東京都"],
])("prefectureOf(%s) は %s", (text, want) => {
  expect(prefectureOf(text)).toBe(want)
})

test("都道府県が読み取れなければ null", () => {
  expect(prefectureOf("アメリカ合衆国")).toBeNull()
  expect(prefectureOf("")).toBeNull()
  expect(prefectureOf(null)).toBeNull()
})
