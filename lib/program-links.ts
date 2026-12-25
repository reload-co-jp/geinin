// 番組ページから、出演芸人の重なる番組へのリンク（サーバー側の静的生成専用）
import { edgeIndex, graph, isThin, programIds } from "@/lib/db"

export type RelatedProgram = {
  id: string
  name: string
  // 両方に出演している芸人・コンビの数
  shared: number
}

const PROGRAMS_SHOWN = 8

const castOf = new Map(
  programIds.map((id) => [
    id,
    new Set((edgeIndex.get(id) ?? []).map((e) => e.source)),
  ])
)
const programsOf = new Map<string, string[]>()
// 検索に出さない（noindex の）番組へは送らない
for (const [id, cast] of castOf)
  if (!isThin(id))
    for (const c of cast) programsOf.set(c, [...(programsOf.get(c) ?? []), id])

// 出演者の多い番組ばかりが並ばないよう、重なりの数を番組の規模で割って比べる
export const relatedPrograms = (
  id: string,
  shown = PROGRAMS_SHOWN
): RelatedProgram[] => {
  const cast = castOf.get(id)
  if (!cast) return []
  const shared = new Map<string, number>()
  for (const c of cast)
    for (const p of programsOf.get(c) ?? [])
      if (p !== id) shared.set(p, (shared.get(p) ?? 0) + 1)
  const closeness = (p: string, n: number) => n / Math.sqrt(castOf.get(p)!.size)
  return [...shared]
    .toSorted(
      ([a, x], [b, y]) =>
        closeness(b, y) - closeness(a, x) || y - x || (a < b ? -1 : 1)
    )
    .slice(0, shown)
    .map(([p, n]) => ({ id: p, name: graph.nodes.get(p)!.label, shared: n }))
}
