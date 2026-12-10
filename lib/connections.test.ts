import { expect, test } from "vitest"
import { db, groupsOfPerson } from "@/lib/db"
import { hasPage, nodeHref } from "@/lib/graph"
import {
  CATEGORY_SHOWN,
  connectionSummary,
  relatedPeople,
  rivalCount,
} from "@/lib/connections"

const personId = (name: string) =>
  `p:${db.people.find((p) => p.name === name)!.id}`
const ids = (cats: ReturnType<typeof relatedPeople>) =>
  cats.flatMap((c) => c.items.map((r) => r.id))

test("相方を先頭の枠に出し、理由に現在のコンビ名を添える", () => {
  const cats = relatedPeople(personId("松本人志"))
  expect(cats[0].type).toBe("partner")
  expect(cats[0].items[0]).toMatchObject({
    name: "浜田雅功",
    reason: "相方（ダウンタウン）",
  })
})

test("師弟の向きを取り違えない", () => {
  const sanma = relatedPeople(personId("明石家さんま")).find(
    (c) => c.type === "master"
  )!
  expect(sanma.items.find((r) => r.name === "笑福亭松之助")?.reason).toMatch(
    /^師匠/
  )
  const matsunosuke = relatedPeople(personId("笑福亭松之助")).find(
    (c) => c.type === "master"
  )!
  expect(
    matsunosuke.items.find((r) => r.name === "明石家さんま")?.reason
  ).toMatch(/^弟子/)
})

test("賞レースのライバルは同じ決勝に多く出た相手を先にする", () => {
  const rival = relatedPeople(personId("哲夫")).find((c) => c.type === "rival")!
  expect(rival.items[0].reason).toMatch(/M-1グランプリの決勝で\d回競演/)
  // 自分のコンビは出さない
  expect(rival.items.map((r) => r.name)).not.toContain("笑い飯")
  expect(rival.more?.href).toMatch(/^\/races\/m1\/\d{4}\/$/)
})

test("枠どうしで同じ人を重ねず、自分と所属コンビを含めない", () => {
  for (const name of ["哲夫", "富澤たけし", "明石家さんま", "松本人志"]) {
    const id = personId(name)
    const cats = relatedPeople(id)
    const all = ids(cats)
    expect(new Set(all).size).toBe(all.length)
    expect(all).not.toContain(id)
    for (const m of groupsOfPerson.get(id.slice(2)) ?? [])
      expect(all).not.toContain(`g:${m.group_id}`)
    for (const c of cats) {
      expect(c.items.length).toBeGreaterThan(0)
      expect(c.items.length).toBeLessThanOrEqual(CATEGORY_SHOWN)
      for (const r of c.items) {
        expect(r.reason).not.toBe("")
        expect(hasPage(r.id)).toBe(true)
      }
    }
  }
})

test("事務所の決勝経験者はコンビとそのメンバーを重ねて出さない", () => {
  const cat = relatedPeople(personId("松本人志")).find(
    (c) => c.type === "agency_finalist"
  )!
  const names = cat.items.map((r) => r.name)
  // 竹若元博の決勝はバッファロー吾郎としての出場だけ
  expect(names).toContain("バッファロー吾郎")
  expect(names).not.toContain("竹若元博")
  expect(cat.items.every((r) => r.reason.startsWith("同じ吉本興業・"))).toBe(
    true
  )
})

test("つながりの要約は登録のある項目だけを数え、リンク先を持つ", () => {
  const id = personId("哲夫")
  const s = connectionSummary(id, { rivals: rivalCount(id) })
  expect(s.find((x) => x.type === "current_group")).toMatchObject({
    value: "笑い飯",
    href: nodeHref(`g:${db.groups.find((g) => g.name === "笑い飯")!.id}`),
  })
  expect(s.find((x) => x.type === "win")?.value).toBe(1)
  expect(s.find((x) => x.type === "final")?.value).toBeGreaterThanOrEqual(9)
  // 師弟の登録がなければ項目自体を出さない
  expect(s.some((x) => x.type === "master" || x.type === "disciple")).toBe(
    false
  )
  const sanma = connectionSummary(personId("明石家さんま"))
  expect(sanma.find((x) => x.type === "master")).toMatchObject({
    value: 1,
    href: "#shitei",
  })
})

test("同期は本人を除いた人数にする", () => {
  const s = connectionSummary(personId("哲夫"), {
    term: { label: "NSC大阪1期", href: "/nsc/osaka/1/", count: 5 },
    debut: { year: 1994, count: 3, estimated: true },
  })
  expect(s.find((x) => x.type === "nsc_doki")?.value).toBe(4)
  expect(s.find((x) => x.type === "debut_doki")).toMatchObject({
    value: 2,
    note: "デビュー年は推定",
  })
})

test("コンビ・グループのページには出さない（芸人ページ専用）", () => {
  const g = `g:${db.groups.find((g) => g.name === "笑い飯")!.id}`
  expect(relatedPeople(g)).toEqual([])
  expect(connectionSummary(g)).toEqual([])
})
