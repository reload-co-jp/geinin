import { expect, test } from "vitest"
import { costarsOf, db, nodeInfo, venues } from "@/lib/db"
import {
  faqOf,
  recommendations,
  ringAfter,
  timelineOf,
  withRing,
} from "@/lib/related"

const personId = (name: string) =>
  `p:${db.people.find((p) => p.name === name)!.id}`
const groupId = (name: string) =>
  `g:${db.groups.find((g) => g.name === name)!.id}`

test("芸人のおすすめは相方を先頭にし、自分と重複を含めない", () => {
  const id = personId("松本人志")
  const r = recommendations(id)
  expect(r.near[0]).toMatchObject({ name: "浜田雅功" })
  expect(r.near[0].reason).toContain("相方")
  const all = [...r.near, ...r.agency, ...r.year].map((x) => x.id)
  expect(all).not.toContain(id)
  expect(new Set(all).size).toBe(all.length)
})

test("年表は年順で、コンビ結成を含む", () => {
  const id = personId("松本人志")
  const t = timelineOf(id, nodeInfo(id)!)
  expect(t.map((e) => e.year)).toEqual(t.map((e) => e.year).toSorted())
  expect(t.some((e) => e.text.includes("ダウンタウン"))).toBe(true)
})

test("よくある質問で相方・事務所・メンバーに答える", () => {
  const p = personId("松本人志")
  const pf = faqOf(p, nodeInfo(p)!)
  expect(pf.find((f) => f.q.includes("相方"))?.a).toContain("浜田雅功")
  expect(pf.find((f) => f.q.includes("所属事務所"))?.a).toBe("吉本興業です。")
  const g = groupId("ココリコ")
  const gf = faqOf(g, nodeInfo(g)!)
  expect(gf.find((f) => f.q.includes("メンバー"))?.a).toContain("遠藤章造")
})

test("ライブ出演のある芸人は共演者と出演劇場をおすすめに出す", () => {
  // 公演データは取り直すたびに変わるので、劇場ページのある会場に出る芸人のうち共演者が最も多い人で確かめる
  const [id] = [...new Set(venues.flatMap((v) => v.regulars.map((x) => x.id)))]
    .filter((x) => x.startsWith("p:"))
    .toSorted((a, b) => costarsOf(b).length - costarsOf(a).length)
  const r = recommendations(id)
  expect(r.live.length).toBeGreaterThan(0)
  expect(r.live[0].reason).toMatch(/共演/)
  expect(r.venues.length).toBeGreaterThan(0)
  const f = faqOf(id, nodeInfo(id)!)
  expect(f.some((x) => x.q.includes("劇場"))).toBe(true)
})

test("同い年のおすすめは同じ生まれ年の芸人だけで、他の枠と重複しない", () => {
  const id = personId("粗品")
  const r = recommendations(id)
  expect(r.birthYear).toBe(1993)
  expect(r.age.length).toBeGreaterThan(0)
  for (const x of r.age) {
    expect(x.reason).toMatch(/^1993年生まれ/)
    expect(db.people.find((p) => `p:${p.id}` === x.id)?.birth_date).toMatch(
      /^1993/
    )
  }
  const all = [
    ...r.near,
    ...r.prelim,
    ...r.live,
    ...r.agency,
    ...r.year,
    ...r.age,
  ].map((x) => x.id)
  expect(new Set(all).size).toBe(all.length)
})

test("ringAfter は並びで自分の直後の人を末尾から先頭へ循環して返す", () => {
  expect(ringAfter(["a", "b", "c", "d"], "c", 3)).toEqual(["d", "a", "b"])
  expect(ringAfter(["a", "b"], "a", 3)).toEqual(["b"])
  expect(ringAfter(["a", "b"], "x", 3)).toEqual([])
})

test("withRing は人気順の上位に ring の顔ぶれを続ける", () => {
  const xs = ["a", "b", "c", "d", "e", "f"].map((id) => ({ id }))
  expect(withRing(xs, ["f", "b"], 4).map((x) => x.id)).toEqual([
    "a",
    "c",
    "f",
    "b",
    "d",
    "e",
  ])
})
