import { expect, test } from "vitest"
import { graph, personById } from "@/lib/db"
import { ENTRIES } from "./data"
import { byUniv, byYear, people, schoolYear, unknownYear } from "./model"

// 登録データの名前が旧芸名・別表記の人
const RENAMED = ["小野島徹 → 小野島トオル", "終了くん → ヤス"]
const plain = (s: string) => s.replace(/[\s・]/g, "").replaceAll("髙", "高")

test("学年は4月2日で区切る", () => {
  expect(schoolYear("2002-04-01")).toBe(2001)
  expect(schoolYear("2002-04-02")).toBe(2002)
  expect(schoolYear("2003-03-25")).toBe(2002)
})

test("リンク先が登録済みで、書いた名前か組と一致する", () => {
  const wrong = ENTRIES.filter((e) => e.who).flatMap((e) => {
    const label = plain(graph.nodes.get(e.who!)?.label ?? "")
    const want = plain(
      e.who!.startsWith("p:") && e.act !== "レインマンズ"
        ? e.name
        : e.act!.replace(/^元/, "")
    )
    return label && (label.includes(want) || want.includes(label))
      ? []
      : [`${e.name} → ${label}`]
  })
  expect(wrong.toSorted()).toEqual(RENAMED.toSorted())
})

test("手入力の生年月日は、登録データにない人だけに書く", () => {
  expect(
    ENTRIES.filter(
      (e) => e.birth && personById.get(e.who?.slice(2) ?? "")?.birth_date
    ).map((e) => e.name)
  ).toEqual([])
})

test("全員が大学別と学年別に1回ずつ載る", () => {
  expect(new Set(people.map((p) => p.label)).size).toBe(ENTRIES.length)
  expect(byUniv.flatMap((u) => u.people)).toHaveLength(people.length)
  expect(byYear.flatMap((y) => y.people).length + unknownYear.length).toBe(
    people.length
  )
  expect(unknownYear.map((p) => p.name).toSorted()).toEqual(
    ["ナルちゃん", "吉田サブ"].toSorted()
  )
})
