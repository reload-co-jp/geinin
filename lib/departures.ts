import type {
  CompetitionResult,
  Db,
  Membership,
  PartialDate,
  Person,
  Source,
} from "@/lib/types"

// 解散せずに続いた組から離れたメンバー（data/departures.json）。/tokushu/dattai/ の元データ。
// person のある人は、元メンバーとしての在籍情報（脱退日）も登録する
export type Departure = {
  // 今の組の id と、離れた当時の組の名前（今と違うときだけ）
  group: string
  group_name?: string
  person?: string
  name: string
  // 脱退日（分かっている桁まで）。null は時期不明
  to: PartialDate
  note: string
  // 出典 id。「wikipedia:記事名」は未登録なら出典も作る
  source: string
  more?: string[]
}
export type DeparturesDump = {
  checked_at: string
  sources: Source[]
  people: (Pick<Person, "id" | "name" | "reading"> & Partial<Person>)[]
  // 途中加入した人: [芸人 id, 組 id, 加入日]
  joined: [string, string, string][]
  departures: Departure[]
}

const WIKI = "wikipedia:"

export const mergeDepartures = (base: Db, dump: DeparturesDump): Db => {
  const formed = new Map(base.groups.map((g) => [g.id, g.formation_date]))
  const memberships = new Map<string, Membership>(
    base.memberships.map((m) => [`${m.person_id} ${m.group_id}`, m])
  )
  const patch = (
    person_id: string,
    group_id: string,
    p: Partial<Membership>
  ) => {
    const k = `${person_id} ${group_id}`
    memberships.set(k, {
      person_id,
      group_id,
      role: null,
      start_date: null,
      end_date: null,
      status: "current",
      ...memberships.get(k),
      ...p,
    })
  }
  for (const [person, group, start_date] of dump.joined)
    patch(person, group, { start_date })

  const added = new Map<string, string[]>()
  for (const d of dump.departures) {
    added.set(d.group, [
      ...(added.get(d.group) ?? []),
      d.source,
      ...(d.more ?? []),
    ])
    // 改名して今の組になる前に離れた人は、今の組の元メンバーには数えない
    if (d.person && !(d.to && d.to < (formed.get(d.group) ?? "")))
      patch(d.person, d.group, { end_date: d.to, status: "former" })
  }

  const known = new Set([...base.sources, ...dump.sources].map((s) => s.id))
  const wiki = [
    ...new Set([
      ...[...added.values()].flat(),
      ...dump.people.flatMap((p) => p.source_ids ?? []),
    ]),
  ].filter((id) => id.startsWith(WIKI) && !known.has(id))
  return {
    ...base,
    people: [
      ...base.people,
      ...dump.people.map((p) => ({
        aliases: [],
        agency_id: null,
        debut_date: null,
        birth_date: null,
        training_school: null,
        training_school_term: null,
        biography: null,
        activity_status: null,
        source_ids: [],
        ...p,
      })),
    ],
    groups: base.groups.map((g) =>
      added.has(g.id)
        ? {
            ...g,
            source_ids: [...new Set([...g.source_ids, ...added.get(g.id)!])],
          }
        : g
    ),
    memberships: [...memberships.values()],
    sources: [
      ...base.sources,
      ...dump.sources,
      ...wiki.map((id) => ({
        id,
        source_name: `Wikipedia「${id.slice(WIKI.length)}」`,
        source_url: `https://ja.wikipedia.org/wiki/${encodeURIComponent(id.slice(WIKI.length))}`,
        source_type: "encyclopedia" as const,
        published_at: null,
        checked_at: dump.checked_at,
      })),
    ],
  }
}

// その結果が在籍中のものか。加入前・脱退後の組の成績を本人の成績に数えないために使う。
// 結果は年までしか分からないので、加入・脱退した年は在籍中とみなす
export const duringMembership = (
  m: Pick<Membership, "start_date" | "end_date">,
  r: Pick<CompetitionResult, "year">
) =>
  (!m.start_date || Number(m.start_date.slice(0, 4)) <= r.year) &&
  (!m.end_date || r.year <= Number(m.end_date.slice(0, 4)))
