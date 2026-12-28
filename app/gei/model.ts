// 芸の種類別の芸人・コンビ一覧。組として付いた種類は組だけを並べ、メンバーを重ねて並べない
import { score } from "@/app/doki/shared"
import { currentGroups } from "@/lib/current-groups"
import { agencyName, db, graph, isThin, ownGeiOf } from "@/lib/db"
import { GEI_TAGS, type GeiSlug } from "@/lib/gei-tags"
import { extraPages } from "@/lib/paging"

export type GeiMember = {
  id: string
  name: string
  photo: string | null
  // 組のメンバーなら組の名前、そうでなければ事務所
  sub: string | null
  gei: GeiSlug[]
  // 根拠が公式プロフィールの特技欄だけの種類
  skillOnly: GeiSlug[]
}

const all: GeiMember[] = [
  ...db.groups.map((g) => ({ ...g, nodeId: `g:${g.id}` })),
  ...db.people.map((p) => ({ ...p, nodeId: `p:${p.id}` })),
]
  .flatMap((e) => {
    const own = ownGeiOf(e.nodeId)
    const gei = own.map((g) => g.slug)
    if (!gei.length || isThin(e.nodeId)) return []
    const node = graph.nodes.get(e.nodeId)
    return [
      {
        id: e.nodeId,
        name: node?.label ?? e.name,
        photo: node?.photo ?? null,
        sub:
          (e.nodeId.startsWith("p:")
            ? currentGroups(e.nodeId)[0]?.name
            : null) ?? agencyName(e.agency_id),
        gei,
        skillOnly: own
          .filter((g) => g.evidence.every((x) => x.skill))
          .map((g) => g.slug),
        score: score(e.nodeId),
      },
    ]
  })
  .toSorted((a, b) => b.score - a.score || (a.id < b.id ? -1 : 1))

export const total = all.length
export const geiPages = GEI_TAGS.map((t) => {
  const hits = all.filter((m) => m.gei.includes(t.slug))
  const members = [
    ...hits.filter((m) => !m.skillOnly.includes(t.slug)),
    ...hits.filter((m) => m.skillOnly.includes(t.slug)),
  ]
  return { slug: t.slug, label: t.label, about: t.about, members }
}).filter((t) => t.members.length > 0)
export type GeiPage = (typeof geiPages)[number]
export const geiPageBySlug = new Map<string, GeiPage>(
  geiPages.map((t) => [t.slug, t])
)

export const GEI_PAGE_SIZE = 300
export const geiExtraPages = () =>
  geiPages.flatMap((t) =>
    extraPages(t.members.length, GEI_PAGE_SIZE).map((n) => ({
      slug: t.slug,
      n,
    }))
  )
