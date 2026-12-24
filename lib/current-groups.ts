import { graph, groupById, groupsOfPerson } from "@/lib/db"

// いま所属しているコンビ・グループ（解散した組・脱退した組は除く）
export const currentGroups = (nodeId: string) =>
  (groupsOfPerson.get(nodeId.replace(/^p:/, "")) ?? []).flatMap((m) => {
    const g = groupById.get(m.group_id)
    return m.status === "current" &&
      g &&
      !g.dissolution_date &&
      g.activity_status !== "disbanded"
      ? [
          {
            id: `g:${g.id}`,
            name: graph.nodes.get(`g:${g.id}`)?.label ?? g.name,
          },
        ]
      : []
  })

// いまのメンバーのうち、条件に合う人が2人以上いる組。members は条件に合う芸人（同じ並び順で返す）
export const groupsAmong = <T extends { id: string }>(members: T[]) =>
  [
    ...Map.groupBy(
      members.flatMap((m) => currentGroups(m.id).map((g) => ({ ...g, m }))),
      (x) => x.id
    ).values(),
  ].flatMap((xs) =>
    xs.length > 1
      ? [{ id: xs[0].id, name: xs[0].name, members: xs.map((x) => x.m) }]
      : []
  )
