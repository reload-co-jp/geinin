import { expect, test } from "vitest"
import { byAgency, finalists, nowPairs, trios } from "./model"

const names = new Set(trios.map((t) => t.name))

test("現在のメンバーが3人の組だけを載せる", () => {
  for (const t of trios) expect(new Set(t.members).size, t.name).toBe(3)
  for (const n of ["東京03", "ロバート", "ネプチューン", "森三中"])
    expect(names.has(n), n).toBe(true)
  // 脱退で2人になった組は別枠
  expect(names.has("四千頭身")).toBe(false)
  expect(nowPairs.map((g) => g.name)).toContain("四千頭身")
})

test("決勝進出組が先に並び、優勝経験は成績に出る", () => {
  expect(trios.slice(0, finalists.length)).toEqual(finalists)
  const tokyo03 = trios.find((t) => t.name === "東京03")!
  expect(tokyo03.record).toContain("キングオブコント2009 優勝")
})

test("事務所別の一覧は全組を1回ずつ載せる", () => {
  expect(byAgency.flatMap((a) => a.trios)).toHaveLength(trios.length)
})
