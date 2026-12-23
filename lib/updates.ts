import type { Db, Group, Person, Source } from "@/lib/types"

// 解散・改名・訃報・契約終了など、報道や事務所の発表で確かめた変更（data/updates.json）。
// 公式プロフィール等の取り込み結果に id で上書きする。aliases は足し、history は更新履歴に出す
export type UpdatesDump = {
  sources: Source[]
  people: Record<string, Partial<Person>>
  groups: Record<string, Partial<Group>>
}

export const applyUpdates = (base: Db, dump: UpdatesDump): Db => {
  const patch = <T extends Person | Group>(
    e: T,
    u: Partial<T> | undefined
  ): T =>
    u
      ? {
          ...e,
          ...u,
          aliases: [...new Set([...e.aliases, ...(u.aliases ?? [])])],
          source_ids: [...new Set([...e.source_ids, ...(u.source_ids ?? [])])],
        }
      : e
  return {
    ...base,
    sources: [...base.sources, ...dump.sources],
    people: base.people.map((p) => patch(p, dump.people[p.id])),
    groups: base.groups.map((g) => patch(g, dump.groups[g.id])),
  }
}
