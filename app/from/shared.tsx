import Link from "next/link"
import { FC } from "react"
import { AdSplit } from "@/components/ad-split"
import { Photo } from "@/components/photo"
import { score } from "@/app/doki/shared"
import { agencyName, db, graph } from "@/lib/db"
import { nodeHref } from "@/lib/graph"
import { PREFECTURES } from "@/lib/prefectures"
import { raceStats, type RaceStats } from "@/lib/race-stats"

export const SHOWN = 5

// 出身地（都道府県）の分かる芸人
const people = db.people.flatMap((p) => {
  const n = p.birthplace && graph.nodes.get(`p:${p.id}`)
  return n ? [{ ...n, birthplace: p.birthplace! }] : []
})

export type FromPerson = (typeof people)[number]

const byName = Map.groupBy(people, (p) => p.birthplace)

// 都道府県ごと（北から）。中は賞レース成績や共演の多い順。芸人のいない県は除く。
// 同じ県の同名は M-1 の出場単位ごとに登録された同一人物なので、上位の1人だけ載せる
export const prefectures = PREFECTURES.flatMap((pref) => {
  const ps = byName.get(pref.name)
  if (!ps) return []
  const scores = new Map(ps.map((p) => [p.id, score(p.id)]))
  const sorted = ps.toSorted(
    (a, b) => scores.get(b.id)! - scores.get(a.id)! || (a.id < b.id ? -1 : 1)
  )
  const samePerson = [...Map.groupBy(sorted, (p) => p.label).values()]
  return [
    {
      ...pref,
      people: samePerson.map((s) => s[0]),
      // 同一人物の登録をまとめた id（賞レース成績の集計用）
      personIds: samePerson.map((s) => s.map((p) => p.id)),
    },
  ]
})

export type FromPrefecture = (typeof prefectures)[number]

// 北海道・東北・関東…の地方ごと
export const regions = [...Map.groupBy(prefectures, (p) => p.region)]

export const fromHref = (slug: string) => `/from/${slug}/`
// 賞レース成績・ニュースのまとめ
export const fromSummaryHref = (slug: string) => `/from/${slug}/summary/`

const statsCache = new Map<string, RaceStats>()
export const fromStats = (pref: FromPrefecture) => {
  const stats = statsCache.get(pref.slug) ?? raceStats(pref.personIds)
  statsCache.set(pref.slug, stats)
  return stats
}

export const FROM_NOTE =
  "出身地は M-1グランプリ公式サイトのメンバー欄、Wikipedia の基礎情報から都道府県だけを採っています。出身地が分かる芸人のみ載せています。"

export const css = `
.from { list-style: none; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(9rem, 1fr)); gap: .5rem; }
.from li { display: flex; gap: .4rem; align-items: center; }
.from li > span { min-width: 0; overflow-wrap: anywhere; }
.from small { display: block; color: var(--muted); font-size: .75rem; }
`

export const Names: FC<{ ps: FromPerson[] }> = ({ ps }) => (
  <AdSplit items={ps} size={150}>
    {(part) => (
      <ul className="from">
        {part.map((p) => (
          <li key={p.id}>
            <Photo src={p.photo} size={40} />
            <span>
              <Link href={nodeHref(p.id)}>{p.label}</Link>
              {p.agencyId && <small>{agencyName(p.agencyId)}</small>}
            </span>
          </li>
        ))}
      </ul>
    )}
  </AdSplit>
)
