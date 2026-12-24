import { describe, expect, test } from "vitest"
import { ageStats, years } from "@/app/age/shared"
import { fromStats, prefectures } from "@/app/from/shared"
import { db } from "@/lib/db"
import { onePerCast } from "@/lib/news-timeline"
import { raceStats } from "@/lib/race-stats"

// 決勝で優勝したコンビと、そのメンバー2人
const win = db.competitionResults.find(
  (r) =>
    r.competition_name === "M-1グランプリ" &&
    r.stage === "決勝" &&
    r.rank === 1 &&
    db.memberships.filter((m) => `g:${m.group_id}` === r.entrant_id).length ===
      2
)!
const members = db.memberships
  .filter((m) => `g:${m.group_id}` === win.entrant_id)
  .map((m) => `p:${m.person_id}`)

describe("raceStats", () => {
  test("同じコンビの2人は人数では2人、回数では1回と数える", () => {
    const one = raceStats([[members[0]]])
    const m1 = (s: typeof one) => s.competitions.find((c) => c.slug === "m1")!
    const both = raceStats(members.map((id) => [id]))
    expect(m1(both).people).toBe(2)
    expect(m1(both).entries).toBe(m1(one).entries)
    expect(m1(both).wins).toBe(m1(one).wins)
    expect(m1(both).best?.rank).toBe(1)
    expect(both.records.every((r) => r.best.rank === 1)).toBe(true)
  })

  test("同一人物の登録をまとめて渡すと1人と数える", () => {
    const s = raceStats([members])
    expect(s.finalists).toBe(1)
    expect(s.records.map((r) => r.id)).toEqual([members[0]])
  })

  test("成績が無ければ空", () => {
    const s = raceStats([["p:いない"]])
    expect([s.finalists, s.entries, s.wins]).toEqual([0, 0, 0])
    expect([...s.competitions, ...s.m1Stages, ...s.records]).toEqual([])
  })

  test("県・生まれ年ごとの集計のつじつまが合う", () => {
    const all = [
      ...prefectures.map(fromStats),
      ...years.map(([y, ps]) => ageStats(y, ps)),
    ]
    for (const s of all) {
      const sum = (f: (c: (typeof s.competitions)[number]) => number) =>
        s.competitions.reduce((n, c) => n + f(c), 0)
      expect(sum((c) => c.entries)).toBe(s.entries)
      expect(sum((c) => c.wins)).toBe(s.wins)
      expect(s.years.reduce((n, y) => n + y.entries, 0)).toBe(s.entries)
      expect(s.years.reduce((n, y) => n + y.wins, 0)).toBe(s.wins)
      expect(s.records.filter((r) => r.finals > 0).length).toBe(s.finalists)
      expect(s.records.filter((r) => r.wins > 0).length).toBe(s.champions)
      // 決勝進出者は、最高成績の順で必ず先頭に並ぶ
      expect(
        s.records.slice(0, s.finalists).every((r) => r.best.stage === "決勝")
      ).toBe(true)
    }
  })
})

test("onePerCast は同じ顔ぶれの記事を最初の1件だけ残す", () => {
  const a = (link: string, nodes: string[]) => ({
    title: link,
    link,
    date: "2026-12-01",
    source: "",
    nodes,
  })
  expect(
    onePerCast([
      a("1", ["p:a", "p:b"]),
      a("2", ["p:b", "p:a"]),
      a("3", ["p:a"]),
    ]).map((x) => x.link)
  ).toEqual(["1", "3"])
})
