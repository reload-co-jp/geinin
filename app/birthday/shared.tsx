import Link from "next/link"
import { FC } from "react"
import {
  samePersonIds,
  thisYear,
  years,
  type AgePerson,
} from "@/app/age/shared"
import { score } from "@/app/doki/shared"
import { Photo } from "@/components/photo"
import { currentGroups, groupsAmong } from "@/lib/current-groups"
import { today } from "@/lib/db"
import { nodeHref } from "@/lib/graph"

export const HREF = "/birthday/"
export const dayHref = (day: string) => `${HREF}${day}/`

// "12-24" → 「12月24日」
export const dayLabel = (day: string) => {
  const [m, d] = day.split("-").map(Number)
  return `${m}月${d}日`
}

// 名前も生年月日も同じ登録は同一人物とみなして1人だけ載せる。生まれたばかりの登録は誤りとみて除く
const people = years.flatMap(([y, ps]) => {
  if (y >= thisYear) return []
  const byId = new Map(ps.map((p) => [p.id, p]))
  return samePersonIds(ps).map(([id]) => byId.get(id)!)
})
export const total = people.length

// 日付ごと。うるう年を含む366日ぶん。中は賞レース成績や共演の多い順
const byDay = Map.groupBy(people, (p) => p.birth.slice(5))
export const days = Array.from({ length: 366 }, (_, i) =>
  new Date(Date.UTC(2024, 0, 1 + i)).toISOString().slice(5, 10)
).flatMap((day) => {
  const ps = byDay.get(day)
  if (!ps) return []
  const scores = new Map(ps.map((p) => [p.id, score(p.id)]))
  return [
    {
      day,
      people: ps.toSorted(
        (a, b) =>
          scores.get(b.id)! - scores.get(a.id)! || (a.id < b.id ? -1 : 1)
      ),
    },
  ]
})
export type Day = (typeof days)[number]
export const findDay = (day: string) => days.find((d) => d.day === day)
export const months = [...Map.groupBy(days, (d) => Number(d.day.slice(0, 2)))]

// 今日から n 日ぶん（ビルド日・日本時間。毎日のデプロイで更新される）
export const upcoming = (n: number) =>
  Array.from({ length: n }, (_, i) =>
    findDay(new Date(Date.parse(today) + i * 864e5).toISOString().slice(5, 10))
  ).filter((d) => d !== undefined)

// 芸人ページからのリンク先。載せていない芸人は null
const dayOf = new Map(people.map((p) => [p.id, p.birth.slice(5)]))
export const birthdayHref = (id: string) => {
  const day = dayOf.get(id)
  return day ? dayHref(day) : null
}

// メンバーの誕生日が同じ組
export const sameDayGroups = (d: Day) => groupsAmong(d.people)

export const NOTE =
  "生年月日が分かる芸人を、賞レース成績や共演の多い順に並べています。年齢は今年の誕生日を迎えた時点です。亡くなった方は載せていません。"

export const css = `
.bd { list-style: none; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(11rem, 1fr)); gap: .6rem; }
.bd li { display: flex; gap: .5rem; align-items: center; }
.bd li > span { min-width: 0; overflow-wrap: anywhere; }
.bd small { display: block; color: var(--muted); font-size: .75rem; }
.bd-cal { list-style: none; padding: 0; display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: .25rem; max-width: 30rem; }
.bd-cal a { display: grid; justify-items: center; padding: .35rem 0; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); text-decoration: none; line-height: 1.3; }
.bd-cal a:hover, .bd-cal a[aria-current] { border-color: var(--accent); }
.bd-cal a[aria-current] { font-weight: 800; }
.bd-cal small { color: var(--muted); font-size: .65rem; font-weight: normal; }
.bd-page h2 { font-size: 1.15rem; margin: 1.5rem 0 .5rem; }
`

export const Names: FC<{ ps: AgePerson[] }> = ({ ps }) => (
  <ul className="bd">
    {ps.map((p) => (
      <li key={p.id}>
        <Photo src={p.photo} size={44} />
        <span>
          <Link href={nodeHref(p.id)}>{p.label}</Link>
          <small>
            {p.birth.slice(0, 4)}年生まれ（
            {thisYear - Number(p.birth.slice(0, 4))}歳）
          </small>
          {currentGroups(p.id)
            .slice(0, 1)
            .map((g) => (
              <small key={g.id}>{g.name}</small>
            ))}
        </span>
      </li>
    ))}
  </ul>
)

export const Calendar: FC<{ days: Day[]; current?: string }> = ({
  days: ds,
  current,
}) => (
  <ul className="bd-cal">
    {ds.map((d) => (
      <li key={d.day}>
        <Link
          href={dayHref(d.day)}
          prefetch={false}
          aria-label={`${dayLabel(d.day)}生まれの芸人 ${d.people.length}人`}
          aria-current={d.day === current ? "page" : undefined}
        >
          {Number(d.day.slice(3))}
          <small>{d.people.length}人</small>
        </Link>
      </li>
    ))}
  </ul>
)
