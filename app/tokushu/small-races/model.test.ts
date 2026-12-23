import { expect, test } from "vitest"
import { smallRaces, WINNER_IDS } from "@/data/small-races"
import { graph } from "@/lib/db"
import { multi, stepped } from "./model"

const key = (s: string) => s.normalize("NFKC").replace(/[\s~～〜!]/g, "")

// 個人ページがなく、コンビのページへリンクする人
const VIA_GROUP = ["宮下兼史鷹（宮下草薙）", "くるま（令和ロマン）"]

test("優勝者のリンク先は登録があり、名前が一致する", () => {
  for (const [name, id] of Object.entries(WINNER_IDS)) {
    const label = graph.nodes.get(id)?.label
    expect(label, name).toBeTruthy()
    if (VIA_GROUP.includes(name)) expect(name).toContain(`（${label}）`)
    else expect(key(name.replace(/（.*）$/, ""))).toBe(key(label!))
  }
})

test("リンク先の対応表に、使われていない名前がない", () => {
  const used = new Set(
    smallRaces.flatMap((r) => r.editions.flatMap((e) => e.winners))
  )
  expect(Object.keys(WINNER_IDS).filter((n) => !used.has(n))).toEqual([])
})

test("大会の id と回の呼び方は重複せず、年は古い順に並ぶ", () => {
  expect(new Set(smallRaces.map((r) => r.id)).size).toBe(smallRaces.length)
  for (const r of smallRaces) {
    const labels = r.editions.map((e) => e.label)
    expect(new Set(labels).size, r.name).toBe(labels.length)
    const years = r.editions.flatMap((e) => e.year ?? [])
    expect(years, r.name).toEqual(years.toSorted((a, b) => a - b))
    expect(r.sources.length).toBeGreaterThan(0)
  }
})

test("本文で触れた優勝歴は集計と一致する", () => {
  expect(stepped.find((s) => s.name === "街裏ぴんく")).toMatchObject({
    year: 2022,
    big: "R-1グランプリ2024",
  })
  expect(multi.find((m) => m.name === "永野")?.count).toBe(2)
  // 同じ大会での連覇だけなら「2つ以上の大会」に入れない
  expect(multi.some((m) => m.name === "ハリウッドザコシショウ")).toBe(false)
})
