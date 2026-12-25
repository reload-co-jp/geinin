import { expect, test } from "vitest"
import { CROSS_SHOWN, crossSections } from "@/app/cross-links"
import { prefectures } from "@/app/from/shared"
import { db } from "@/lib/db"

const osaka = prefectures.find((p) => p.slug === "osaka")!
const ids = osaka.people.map((p) => p.id)

test("自分の切り口を除き、当てはまる人の多い順に件数を絞って出す", () => {
  const sections = crossSections(ids, { exclude: ["from"] })
  expect(sections.map((s) => s.axis)).toContain("doki")
  expect(sections.map((s) => s.axis)).not.toContain("from")
  for (const { links } of sections) {
    expect(links.length).toBeLessThanOrEqual(CROSS_SHOWN)
    const counts = links.map((l) => l.count)
    expect(counts).toEqual(counts.toSorted((a, b) => b - a))
    expect(Math.min(...counts)).toBeGreaterThanOrEqual(2)
  }
})

test("数えた人数はリンク元の人数を超えず、出身地は全員に当てはまる", () => {
  const from = crossSections(ids).find((s) => s.axis === "from")!
  expect(from.links).toEqual([
    { href: "/from/osaka/", label: "大阪府出身", count: ids.length },
  ])
})

test("コンビは現在のメンバーに読み替える", () => {
  const g = db.groups.find((x) => x.name === "ダウンタウン")!
  const members = db.memberships
    .filter((m) => m.group_id === g.id && m.status === "current")
    .map((m) => `p:${m.person_id}`)
  expect(crossSections([`g:${g.id}`], { min: 1 })).toEqual(
    crossSections(members, { min: 1 })
  )
})
