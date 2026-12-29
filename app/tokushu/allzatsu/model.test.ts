import { expect, test } from "vitest"
import { db, graph, resultsOf } from "@/lib/db"
import {
  ENTRANTS,
  FINALISTS,
  HOSTS,
  NO_BATTLE,
  RUNNERS_UP,
  UNREGISTERED,
} from "./data"
import { champion, editions, idOf, repeaters, stepped } from "./model"

test("歴代の優勝と準優勝が過不足なくそろう", () => {
  expect(Object.keys(RUNNERS_UP)).toEqual(
    editions.map((e) => e.label).toReversed()
  )
  // 1996年以降は、開催のない年を除いて毎年ある
  const years = new Set([...editions.map((e) => e.year), ...NO_BATTLE])
  expect(years.size).toBe(champion.year - 1996 + 1)
  expect(champion).toMatchObject({ year: 2026, winner: "華山" })
})

test("2026年の出場者は30組で、決勝の3組を含む", () => {
  expect(new Set(ENTRANTS).size).toBe(30)
  for (const f of FINALISTS) expect(ENTRANTS).toContain(f)
  // 同名の別の組ではないことを、メンバーで確かめる
  const kazan = idOf("華山")!.slice(2)
  const members = db.memberships
    .filter((m) => m.group_id === kazan)
    .map((m) => graph.nodes.get(`p:${m.person_id}`)?.label)
  expect(members).toEqual(expect.arrayContaining(["にこらす", "やすい"]))
})

test("リンクにならない名前は、登録がないと分かっているものだけ", () => {
  const names = [
    ...editions.flatMap((e) => [e.winner, e.second]),
    ...ENTRANTS,
    ...HOSTS.flatMap((h) => h.names),
    "コバタユウ",
    "タレンチ",
    "吉村崇",
    "平成ノブシコブシ",
  ]
  expect([...new Set(names.filter((n) => !idOf(n)))].toSorted()).toEqual(
    UNREGISTERED.toSorted()
  )
})

test("本文で触れた記録は集計と一致する", () => {
  expect(repeaters.filter((r) => r.wins.length > 1).map((r) => r.name)).toEqual(
    ["アインシュタイン"]
  )
  expect(repeaters[0]).toMatchObject({
    name: "クロスバー直撃",
    wins: ["2016年"],
  })
  expect(repeaters[0].seconds).toHaveLength(4)
  const m1 = (name: string, year: number) =>
    resultsOf(idOf(name)!).some(
      (r) =>
        r.competition_name === "M-1グランプリ" &&
        r.year === year &&
        r.stage === "決勝" &&
        r.rank === 1
    )
  expect(m1("たくろう", 2025)).toBe(true)
  expect(m1("豪快キャプテン", 2026)).toBe(true)
  expect(stepped.find((s) => s.name === "粗品")?.titles).toContainEqual(
    expect.objectContaining({ label: "M-1グランプリ2018", as: "霜降り明星" })
  )
})
