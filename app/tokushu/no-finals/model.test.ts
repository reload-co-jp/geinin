import { expect, test } from "vitest"
import { semiEntries } from "@/app/ranking/shared"
import { counts, elsewhere, otherNames, recent, winners } from "./model"

const finalists = new Set(semiEntries.filter((e) => e.final).map((e) => e.id))

test("本人もメンバーも3大会の決勝に進んでいない出場者だけを載せる", () => {
  for (const r of [...counts, ...recent, ...winners]) {
    expect(finalists.has(r.id), r.name).toBe(false)
    expect(
      otherNames(r.id).filter((x) => finalists.has(x)),
      r.name
    ).toEqual([])
  }
})

test("メンバーが個人で決勝に進んだコンビは別枠に分ける", () => {
  // セルライトスパは大須賀健剛が R-1 2019 で決勝進出
  expect(counts.map((r) => r.name)).not.toContain("セルライトスパ")
  expect(elsewhere.find((r) => r.name === "セルライトスパ")?.detail).toContain(
    "R-1 2019"
  )
})

test("ほかの大会の優勝者を載せる", () => {
  expect(winners.find((r) => r.name === "ガクテンソク")?.detail).toContain(
    "THE SECOND2024 優勝"
  )
})

test("決勝に進んだグループの元メンバーは、個人名義でも載せない", () => {
  // 鈴木つかさは、2006年に M-1 の決勝へ進んだザ・プラン9の元メンバー
  const names = counts.map((r) => r.name)
  expect(names).not.toContain("鈴木つかさ")
  expect(names).not.toContain("ライセンス藤原")
})

test("決勝の後にグループへ加入した人の組は、決勝未進出のまま載せる", () => {
  // チョップリンの2人がザ・プラン9に加入したのは、M-1 2006 の決勝より後の2020年
  expect(counts.map((r) => r.name)).toContain("チョップリン")
})
