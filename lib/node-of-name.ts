import { db } from "@/lib/db"
import { normalize } from "@/lib/graph"

const idsByName = Map.groupBy(
  [
    ...db.people.map((p) => ({
      id: `p:${p.id}`,
      names: [p.name, ...p.aliases],
    })),
    ...db.groups.map((g) => ({
      id: `g:${g.id}`,
      names: [g.name, ...g.aliases],
    })),
  ].flatMap(({ id, names }) =>
    [...new Set(names.map(normalize))].map((name) => ({ id, name }))
  ),
  (x) => x.name
)

const only = <T>(xs: T[]) => (xs.length === 1 ? xs[0] : null)

// 番組の出演者名 → 登録のある芸人・組のノード id。
// 同じ名前が複数あるときは、誰のことか分からないので null
export const nodeOfName = (name: string) =>
  only(idsByName.get(normalize(name)) ?? [])?.id ?? null

// 同じ名前が複数あっても、M-1 の出場記録だけから登録した人（id に -m1- が付く。
// 同じ人の別のコンビでの出場が多い）を除いて1人に決まれば、その人とみなす
export const nodeOfTvName = (name: string) =>
  nodeOfName(name) ??
  only(
    (idsByName.get(normalize(name)) ?? []).filter((x) => !x.id.includes("-m1-"))
  )?.id ??
  null
