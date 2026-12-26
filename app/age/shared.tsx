import Link from "next/link"
import { FC } from "react"
import { AdSplit } from "@/components/ad-split"
import { Photo } from "@/components/photo"
import { score } from "@/app/doki/shared"
import { db, graph, today } from "@/lib/db"
import { nodeHref } from "@/lib/graph"
import { ageOn } from "@/lib/latest"
import { raceStats, type RaceStats } from "@/lib/race-stats"

export const SHOWN = 5

// 年齢はビルド時点（日本時間）で数える
export const thisYear = Number(today.slice(0, 4))

// 生年月日の分かる存命の芸人。明らかに誤った生年（1900年より前）は除く
const people = db.people
  .filter(
    (p) =>
      /^\d{4}-\d{2}-\d{2}$/.test(p.birth_date ?? "") &&
      Number(p.birth_date!.slice(0, 4)) >= 1900 &&
      p.birth_date! <= today &&
      p.activity_status !== "deceased"
  )
  .flatMap((p) => {
    const n = graph.nodes.get(`p:${p.id}`)
    return n
      ? [
          {
            ...n,
            birth: p.birth_date!,
            age: ageOn(p.birth_date!, today),
          },
        ]
      : []
  })

export type AgePerson = (typeof people)[number]

// 生年ごと（若い順）。中は賞レース成績や共演の多い順
export const years = [
  ...Map.groupBy(people, (p) => Number(p.birth.slice(0, 4))),
]
  .toSorted(([a], [b]) => b - a)
  .map(([y, ps]) => {
    const scores = new Map(ps.map((p) => [p.id, score(p.id)]))
    return [
      y,
      ps.toSorted(
        (a, b) =>
          scores.get(b.id)! - scores.get(a.id)! || (a.id < b.id ? -1 : 1)
      ),
    ] as const
  })

// 賞レース成績・ニュースのまとめ
export const ageSummaryHref = (year: number) => `/age/${year}/summary/`

// 名前も生年月日も同じ登録は、M-1 の出場単位ごとに登録された同一人物とみなしてまとめる
export const samePersonIds = (ps: readonly AgePerson[]) =>
  [...Map.groupBy(ps, (p) => `${p.label} ${p.birth}`).values()].map((s) =>
    s.map((p) => p.id)
  )

const statsCache = new Map<number, RaceStats>()
export const ageStats = (year: number, ps: readonly AgePerson[]) => {
  const stats = statsCache.get(year) ?? raceStats(samePersonIds(ps))
  statsCache.set(year, stats)
  return stats
}

// 今年の誕生日を迎えた時点の年齢
export const ageOf = (year: number) => thisYear - year

// 10代・20代…の年代ごと
export const decades = [
  ...Map.groupBy(years, ([y]) => Math.floor(ageOf(y) / 10) * 10),
]

export const AGE_NOTE =
  "生年月日が分かる芸人のみ載せています。年齢は今年の誕生日を迎えた時点で、名前の下は現在の年齢と誕生日です。"

export const css = `
.age { list-style: none; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(9rem, 1fr)); gap: .5rem; }
.age li { display: flex; gap: .4rem; align-items: center; }
.age li > span { min-width: 0; overflow-wrap: anywhere; }
.age small { display: block; color: var(--muted); font-size: .75rem; }
`

const md = (d: string) => `${Number(d.slice(5, 7))}/${Number(d.slice(8))}`

export const Names: FC<{ ps: AgePerson[] }> = ({ ps }) => (
  <AdSplit items={ps} size={150}>
    {(part) => (
      <ul className="age">
        {part.map((p) => (
          <li key={p.id}>
            <Photo src={p.photo} size={40} />
            <span>
              <Link href={nodeHref(p.id)}>{p.label}</Link>
              <small>
                {p.age}歳・{md(p.birth)}生
              </small>
            </span>
          </li>
        ))}
      </ul>
    )}
  </AdSplit>
)
