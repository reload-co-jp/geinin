// コンビの年齢差ランキング（特集記事）。2人の生年月日から計算する
import { ranked, type RankRow } from "@/app/ranking/shared"
import {
  agencyName,
  db,
  graph,
  membersOfGroup,
  personById,
  resultsOf,
  today,
} from "@/lib/db"
import { raceSlugs } from "@/lib/graph"
import { ageOn } from "@/lib/latest"

export const HREF = "/tokushu/age-gap/"
export const TITLE =
  "コンビの年齢差ランキング｜年の差コンビ・同い年コンビの芸人一覧"

const FULL_DATE = /^\d{4}-\d{2}-\d{2}$/
// 登録の誤り（生まれてすぐの年など）を除くための下限
const MIN_AGE = 6
const valid = (birth: string | null): birth is string =>
  !!birth &&
  FULL_DATE.test(birth) &&
  birth >= "1900" &&
  ageOn(birth, today) >= MIN_AGE

export type Pair = {
  id: string
  name: string
  photo: string | null
  agency: string | null
  // 年上が先
  members: { id: string; name: string; birth: string }[]
  // 誕生日で数えた満年数の差と、日数の差
  years: number
  days: number
  finals: number
}

// 年上が生まれてから年下が生まれるまでの満年数
export const yearsBetween = (older: string, younger: string) =>
  ageOn(older, younger)

export const pairs: Pair[] = db.groups
  .filter(
    (g) =>
      g.group_type === "combi" &&
      !g.dissolution_date &&
      g.activity_status !== "disbanded"
  )
  .flatMap((g) => {
    const people = (membersOfGroup.get(g.id) ?? [])
      .filter((m) => m.status === "current")
      .flatMap((m) => personById.get(m.person_id) ?? [])
    if (
      people.length !== 2 ||
      !people.every(
        (p) => valid(p.birth_date) && p.activity_status !== "deceased"
      )
    )
      return []
    const members = people
      .map((p) => ({ id: `p:${p.id}`, name: p.name, birth: p.birth_date! }))
      .toSorted((a, b) => (a.birth < b.birth ? -1 : 1))
    const id = `g:${g.id}`
    return [
      {
        id,
        name: graph.nodes.get(id)?.label ?? g.name,
        photo: graph.nodes.get(id)?.photo ?? null,
        agency: agencyName(g.agency_id) ?? null,
        members,
        years: yearsBetween(members[0].birth, members[1].birth),
        days: Math.round(
          (Date.parse(members[1].birth) - Date.parse(members[0].birth)) / 864e5
        ),
        finals: resultsOf(id).filter(
          (r) => r.stage === "決勝" && raceSlugs[r.competition_name]
        ).length,
      },
    ]
  })
  .toSorted((a, b) => b.days - a.days || a.name.localeCompare(b.name, "ja"))
const byId = new Map(pairs.map((p) => [p.id, p]))
export const pairOf = (id: string) => byId.get(id) ?? null

const rows = (ps: Pair[]): RankRow[] =>
  ranked(
    ps.map((p) => ({
      id: p.id,
      name: p.name,
      photo: p.photo,
      value: p.years,
      detail: `${p.members
        .map((m) => `${m.name}（${m.birth.slice(0, 4)}年生まれ）`)
        .join("・")}${p.agency ? ` / ${p.agency}` : ""}`,
    }))
  )
export const gaps = rows(pairs).filter((r) => r.rank <= 50)

// 賞レースの決勝に進んだことのあるコンビだけの順位
export const finalists = pairs.filter((p) => p.finals > 0)
export const finalistGaps = rows(finalists).filter((r) => r.rank <= 30)

const popular = (a: Pair, b: Pair) =>
  b.finals - a.finals || a.name.localeCompare(b.name, "ja")

// 生年月日がまったく同じコンビ
export const sameBirthday = pairs.filter((p) => p.days === 0).toSorted(popular)

// 学年（4月2日〜翌年4月1日生まれ）が同じ、決勝経験のあるコンビ
export const schoolYear = (birth: string) =>
  Number(birth.slice(0, 4)) - (birth.slice(5) <= "04-01" ? 1 : 0)
const isClassmate = (p: Pair) =>
  schoolYear(p.members[0].birth) === schoolYear(p.members[1].birth)
export const classmates = pairs.filter(isClassmate)
export const classmateFinalists = finalists
  .filter(isClassmate)
  .toSorted(popular)

export const over10 = pairs.filter((p) => p.years >= 10)

// 年齢差ごとの組数。10歳以上は最後の区分にまとめる
export const distribution = Array.from({ length: 11 }, (_, n) => ({
  key: String(n),
  values: [
    pairs.filter((p) => (n === 10 ? p.years >= 10 : p.years === n)).length,
  ],
}))
