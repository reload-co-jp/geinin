// 芸人の身長ランキング（特集記事）。値はすべて吉本興業の公式プロフィール（db.ts の heightOf）
import type { RankRow } from "@/app/ranking/shared"
import { db, graph, groupsOfPerson, heightOf, resultsOf } from "@/lib/db"
import { raceSlugs } from "@/lib/graph"

export const HREF = "/tokushu/height/"
export const TITLE =
  "芸人の身長ランキング｜吉本の高身長・低身長一覧とコンビの身長差"

// 公式では1人分の項目になっているが、実際は2人組なので除く
const NOT_A_PERSON = new Set(["若井はんじ・けんじ"])

const current = Map.groupBy(
  db.memberships.filter((m) => m.status === "current"),
  (m) => m.group_id
)
const activeGroups = db.groups.filter(
  (g) => g.activity_status !== "disbanded" && !g.dissolution_date
)
const activeGroupIds = new Set(activeGroups.map((g) => g.id))

export type Talent = {
  id: string
  name: string
  photo: string | null
  height: number
  // 所属コンビ・グループ（解散・脱退したものは除く）
  groups: string[]
  // 賞レースの決勝に進んだ回数
  finals: number
}

export const talents: Talent[] = db.people
  .flatMap((p) => {
    const height = heightOf(p)
    if (
      !height ||
      NOT_A_PERSON.has(p.name) ||
      ["deceased", "retired"].includes(p.activity_status ?? "")
    )
      return []
    const id = `p:${p.id}`
    return [
      {
        id,
        name: p.name,
        photo: graph.nodes.get(id)?.photo ?? null,
        height,
        groups: (groupsOfPerson.get(p.id) ?? [])
          .filter(
            (m) => m.status === "current" && activeGroupIds.has(m.group_id)
          )
          .flatMap((m) => graph.nodes.get(`g:${m.group_id}`)?.label ?? []),
        finals: resultsOf(id).filter(
          (r) => r.stage === "決勝" && raceSlugs[r.competition_name]
        ).length,
      },
    ]
  })
  .toSorted((a, b) => b.height - a.height || a.name.localeCompare(b.name, "ja"))

const byId = new Map(talents.map((t) => [t.id, t]))

const detailOf = (t: Talent) =>
  [t.groups.join("・"), t.finals && `賞レース決勝${t.finals}回`]
    .filter(Boolean)
    .join(" / ")

// 並べ替え済みの行に順位を付ける。同じ値は同順位（1, 2, 2, 4…）
const withRank = (rows: Omit<RankRow, "rank">[]): RankRow[] =>
  rows.map((r) => ({
    ...r,
    rank: rows.findIndex((x) => x.value === r.value) + 1,
  }))
const rows = (ts: Talent[]) =>
  withRank(
    ts.map((t) => ({
      id: t.id,
      name: t.name,
      photo: t.photo,
      value: t.height,
      detail: detailOf(t),
    }))
  )

export const TALL_FROM = 185
export const SHORT_TO = 150
const ascending = talents.toSorted(
  (a, b) => a.height - b.height || a.name.localeCompare(b.name, "ja")
)
export const tall = rows(talents.filter((t) => t.height >= TALL_FROM))
export const short = rows(ascending.filter((t) => t.height <= SHORT_TO))

// 芸人ページに出す順位。高い順と低い順のうち、上位になるほうを返す
export const placeOf = (id: string) => {
  const t = byId.get(id)
  if (!t) return null
  const high = talents.filter((x) => x.height > t.height).length + 1
  const low = talents.filter((x) => x.height < t.height).length + 1
  return {
    height: t.height,
    order: high <= low ? "高い順" : "低い順",
    place: Math.min(high, low),
  }
}

export const average =
  Math.round(
    (talents.reduce((sum, t) => sum + t.height, 0) / talents.length) * 10
  ) / 10
export const over180 = talents.filter((t) => t.height >= 180).length

// 賞レースの決勝経験者だけの順位
const finalists = (ts: Talent[]) => ts.filter((t) => t.finals > 0)
export const finalistCount = finalists(talents).length
export const tallFinalists = rows(finalists(talents)).filter(
  (r) => r.rank <= 20
)
export const shortFinalists = rows(finalists(ascending)).filter(
  (r) => r.rank <= 20
)

// 現メンバー2人の身長がそろうコンビ
export const pairs = activeGroups.flatMap((g) => {
  const ms = current.get(g.id) ?? []
  const both = ms
    .flatMap((m) => byId.get(`p:${m.person_id}`) ?? [])
    .toSorted((a, b) => b.height - a.height)
  if (g.group_type !== "combi" || ms.length !== 2 || both.length !== 2)
    return []
  const [a, b] = both
  return [
    {
      id: `g:${g.id}`,
      name: g.name,
      photo: graph.nodes.get(`g:${g.id}`)?.photo ?? null,
      detail: `${a.name} ${a.height}cm・${b.name} ${b.height}cm`,
      gap: Math.round((a.height - b.height) * 10) / 10,
      average: (a.height + b.height) / 2,
    },
  ]
})
const pairRows = (key: "gap" | "average") =>
  withRank(
    pairs
      .toSorted((a, b) => b[key] - a[key] || a.name.localeCompare(b.name, "ja"))
      .map(({ gap, average, ...p }) => ({ ...p, value: { gap, average }[key] }))
  )
export const gaps = pairRows("gap").filter((r) => r.rank <= 20)
export const tallPairs = pairRows("average").filter((r) => r.rank <= 10)
export const evenPairs = pairs
  .filter((p) => p.gap === 0)
  .toSorted((a, b) => a.name.localeCompare(b.name, "ja"))

// 1cm ごとの一覧。小数の値（177.5cm など）は切り捨てた cm に入れる
export const byCm = [
  ...Map.groupBy(talents, (t) => Math.floor(t.height)),
].toSorted(([a], [b]) => b - a)

// 5cm きざみの分布。該当のない区間も 0 で埋める
const band = (h: number) => Math.floor(h / 5) * 5
const bands = Map.groupBy(talents, (t) => band(t.height))
const low = band(ascending[0].height)
export const distribution = Array.from(
  { length: (band(talents[0].height) - low) / 5 + 1 },
  (_, i) => ({
    key: String(low + i * 5),
    values: [bands.get(low + i * 5)?.length ?? 0],
  })
)
