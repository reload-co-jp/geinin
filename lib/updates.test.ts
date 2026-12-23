import { expect, test } from "vitest"
import updates from "@/data/updates.json"
import { db } from "@/lib/db"
import { dropStaleDissolutions } from "@/lib/m1"
import { applyUpdates, type UpdatesDump } from "@/lib/updates"
import { mergeMembers } from "../scripts/import-agencies.mjs"

const dump = updates as unknown as UpdatesDump

test("updates.json の id と出典はすべて登録済み", () => {
  const people = new Set(db.people.map((p) => p.id))
  const groups = new Set(db.groups.map((g) => g.id))
  const sources = new Set(db.sources.map((s) => s.id))
  expect(Object.keys(dump.people).filter((id) => !people.has(id))).toEqual([])
  expect(Object.keys(dump.groups).filter((id) => !groups.has(id))).toEqual([])
  expect(
    [...Object.values(dump.people), ...Object.values(dump.groups)]
      .flatMap((e) => e.source_ids ?? [])
      .filter((s) => !sources.has(s))
  ).toEqual([])
})

test("上書きは項目ごとで、aliases と出典は足す", () => {
  const g = db.groups[0]
  const [out] = applyUpdates(
    { ...db, groups: [{ ...g, aliases: ["旧"], source_ids: ["a"] }] },
    {
      sources: [],
      people: {},
      groups: {
        [g.id]: { aliases: ["新"], source_ids: ["b"], dissolution_date: null },
      },
    }
  ).groups
  expect(out).toMatchObject({
    name: g.name,
    aliases: ["旧", "新"],
    source_ids: ["a", "b"],
  })
})

test("解散年より後に M-1 へ出ている組は、Wikipedia の解散年を採らない", () => {
  const base = db.groups[0]
  const g = (id: string, dissolution_date: string | null) => ({
    ...base,
    id,
    dissolution_date,
    activity_status: dissolution_date ? ("disbanded" as const) : null,
  })
  const entry = (id: string, year: number) => ({
    id: `${id}-${year}`,
    competition_name: "M-1グランプリ",
    year,
    entrant_id: `g:${id}`,
    stage: "1回戦" as const,
    rank: null,
    score: null,
    source_ids: [],
  })
  const out = dropStaleDissolutions(
    {
      ...db,
      groups: [g("a", "2011"), g("b", "2020"), g("c", "2011")],
      competitionResults: [
        entry("a", 2026),
        entry("b", 2020),
        entry("c", 2026),
      ],
    },
    { ...db, groups: [g("a", null), g("b", null), g("c", "2011")] }
  )
  expect(out.groups.map((x) => x.dissolution_date)).toEqual([
    null,
    "2020",
    "2011",
  ])
})

test("メンバー欄から外れた人は並びを変えずに left を付けて残す", () => {
  const m = (name: string) => ({ name, kana: null })
  expect(
    mergeMembers([m("甲"), m("乙"), m("丙")], [m("甲"), m("丙"), m("丁")])
  ).toEqual([m("甲"), { ...m("乙"), left: true }, m("丙"), m("丁")])
  expect(mergeMembers([m("甲")], null)).toEqual([m("甲")])
  expect(mergeMembers([m("甲")], [])).toEqual([m("甲")])
  expect(mergeMembers([{ ...m("甲"), left: true }], [m("甲")])).toEqual([
    m("甲"),
  ])
})

test("旧コンビ名での M-1 出場が今の組につながる", () => {
  const years = db.competitionResults
    .filter((r) => r.entrant_id === "g:y2870" && r.year === 2015)
    .map((r) => r.stage)
  expect(years).toContain("準決勝")
})
