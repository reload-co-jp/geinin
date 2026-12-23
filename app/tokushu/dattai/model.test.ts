import { expect, test } from "vitest"
import { rankingBySlug } from "@/app/ranking/shared"
import {
  db,
  departures,
  groupById,
  membersOfGroup,
  personById,
  resultsOf,
} from "@/lib/db"
import { comebacks, left, thisYear } from "./model"

test("脱退データの id と出典はすべて登録済みで、重複しない", () => {
  const sources = new Set(db.sources.map((s) => s.id))
  for (const d of departures.departures) {
    expect(groupById.has(d.group), d.group).toBe(true)
    if (d.person) expect(personById.has(d.person), d.person).toBe(true)
    for (const s of [d.source, ...(d.more ?? [])])
      expect(sources.has(s), s).toBe(true)
  }
  expect(new Set(left.map((l) => l.key)).size).toBe(left.length)
  expect(sources.size).toBe(db.sources.length)
  expect(new Set(db.people.map((p) => p.id)).size).toBe(db.people.length)
})

test("2026年の脱退を新しい順に並べる", () => {
  expect(thisYear.map((l) => l.name)).toEqual([
    "杉山裕之",
    "都築拓紀",
    "大槻オドル",
    "松田大輔",
  ])
})

test("離れた人を、脱退日つきの元メンバーとして登録する", () => {
  const m = membersOfGroup.get("y3450")?.find((x) => x.status === "former")
  expect(m).toMatchObject({ person_id: "uminoyuuji", end_date: "2025-02-09" })
  // 改名して今の組になる前に離れた人は含めない
  expect(membersOfGroup.get("y6945")?.map((x) => x.person_id)).not.toContain(
    "y7263"
  )
})

test("脱退後の決勝だけを載せる", () => {
  expect(comebacks.find((c) => c.group.name === "ジェラードン")?.finals).toBe(
    "キングオブコント 2026年優勝"
  )
  expect(comebacks.map((c) => c.group.name)).not.toContain("GAG")
})

test("個人の決勝進出回数に、脱退後・加入前の組の成績を含めない", () => {
  const value = (id: string) =>
    rankingBySlug.get("people")!.rows.find((r) => r.id === id)?.value
  expect(value("p:uminoyuuji")).toBe(1)
  expect(value("p:y3425")).toBe(2)
  expect(resultsOf("p:uminoyuuji").filter((r) => r.year > 2025)).toEqual([])
})
