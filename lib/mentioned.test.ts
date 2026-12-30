import { expect, test } from "vitest"
import agencies from "@/data/agencies.json"
import { db as manual } from "@/data/db"
import mentioned from "@/data/mentioned.json"
import entrants from "@/data/semifinal-entrants.json"
import yoshimoto from "@/data/yoshimoto.json"
import { mergeAgencies, type AgencyDump } from "@/lib/agencies"
import { mergeEntrants, type EntrantsDump } from "@/lib/semifinals"
import { mergeYoshimoto, type YoshimotoDump } from "@/lib/yoshimoto"

const base = mergeEntrants(
  mergeAgencies(
    mergeYoshimoto(manual, yoshimoto as YoshimotoDump),
    agencies as AgencyDump
  ),
  entrants as unknown as EntrantsDump
)

// 二重になると、組のメンバーとの名前の照合（lib/m1.ts）で1人に決まらなくなる
test("公式プロフィールなどで付いている所属を重ねて登録していない", () => {
  const has = new Set(
    base.memberships.map((m) => `${m.person_id} ${m.group_id}`)
  )
  expect(mentioned.members.filter(([p, g]) => has.has(`${p} ${g}`))).toEqual([])
})

test("芸人・組の id が登録済みのものと重ならず、所属は登録のある id を指す", () => {
  const people = new Set(base.people.map((p) => p.id))
  const groups = new Set(base.groups.map((g) => g.id))
  expect(mentioned.people.filter((p) => people.has(p.id))).toEqual([])
  expect(mentioned.groups.filter((g) => groups.has(g.id))).toEqual([])
  for (const p of mentioned.people) people.add(p.id)
  for (const g of mentioned.groups) groups.add(g.id)
  expect(
    mentioned.members.filter(([p, g]) => !people.has(p) || !groups.has(g))
  ).toEqual([])
})
