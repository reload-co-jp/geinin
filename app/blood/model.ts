// 血液型別の芸人一覧。値はすべて吉本興業の公式プロフィール（db.ts の bloodOf）
import { score } from "@/app/doki/shared"
import { currentGroups, groupsAmong } from "@/lib/current-groups"
import { bloodOf, db, graph } from "@/lib/db"

export const HREF = "/blood/"
export const bloodHref = (slug: string) => `${HREF}${slug}/`

export type Talent = {
  id: string
  name: string
  photo: string | null
  blood: string
  group: string | null
}

const TYPES = ["A", "B", "O", "AB"]

const all: Talent[] = db.people
  .flatMap((p) => {
    const blood = bloodOf(p)
    const id = `p:${p.id}`
    return blood && TYPES.includes(blood) && p.activity_status !== "deceased"
      ? [
          {
            id,
            name: graph.nodes.get(id)?.label ?? p.name,
            photo: graph.nodes.get(id)?.photo ?? null,
            blood,
            group: currentGroups(id)[0]?.name ?? null,
            score: score(id),
          },
        ]
      : []
  })
  .toSorted((a, b) => b.score - a.score || (a.id < b.id ? -1 : 1))

export const total = all.length

export const types = TYPES.map((type) => {
  const members = all.filter((t) => t.blood === type)
  return {
    type,
    slug: type.toLowerCase(),
    label: `${type}型`,
    members,
    percent: Math.round((members.length / total) * 1000) / 10,
    // いまのメンバーに同じ血液型が2人以上いる組
    groups: groupsAmong(members),
  }
})
export type BloodType = (typeof types)[number]
export const typeBySlug = new Map(types.map((t) => [t.slug, t]))

const byId = new Map(all.map((t) => [t.id, t]))
export const typeOf = (id: string) =>
  types.find((t) => t.type === byId.get(id)?.blood) ?? null

// 2人とも血液型の分かるコンビの組み合わせ（A型×O型 など）。多い順
const pairs = groupsAmong(all).filter(
  (g) =>
    g.members.length === 2 &&
    graph.nodes.get(g.id) &&
    db.groups.find((x) => `g:${x.id}` === g.id)?.group_type === "combi"
)
export const pairTotal = pairs.length
export const combinations = [
  ...Map.groupBy(pairs, (g) =>
    g.members
      .map((m) => m.blood)
      .toSorted((a, b) => TYPES.indexOf(a) - TYPES.indexOf(b))
      .map((b) => `${b}型`)
      .join("×")
  ),
]
  .map(([key, gs]) => ({ key, groups: gs }))
  .toSorted((a, b) => b.groups.length - a.groups.length)
