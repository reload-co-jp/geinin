// 解散したコンビ・トリオ（特集記事）。顔ぶれも年も登録データから計算する
import { node, ranked } from "@/app/ranking/shared"
import { db, groupById, personById } from "@/lib/db"
import type { CompetitionResult, Group } from "@/lib/types"

export const HREF = "/tokushu/kaisan/"
export const TITLE =
  "解散したお笑いコンビ・トリオまとめ｜2026年の解散一覧と解散後の新コンビ"
export const YEAR = 2026

// 解散として扱わない組
const EXCLUDED = new Set([
  "y261", // 西川のりお・上方よしお（吉本の公式プロフィールに現在もコンビで掲載）
  "y270", // 中田カウス（中田カウス・ボタンの記事と対応する個人のページ）
])
// 同じ人が別の id で登録されているもの（新しい組のメンバー → 解散した組のメンバー）
const SAME_PERSON: Record<string, string> = {
  "jinrikisha-m1-42928-2": "jinrikisha-morimotoshintaro", // しんみの森本しんたろう
  "jinrikisha-m1-43635-1": "omaccha", // ツヤキのお抹茶
}
// 解散後に、以前からある組へ加入した人。結成年だけでは見分けられない
const JOINED = new Set([
  "y2835 y402", // 安田ファニー（コマンダンテ → GAG、2023年加入）
  "y7162 plan9", // 爆ノ介（カバと爆ノ介 → ザ・プラン9、2016年の解散後に加入）
])

const yearOf = (d: string) => Number(d.slice(0, 4))
const same = (id: string) => SAME_PERSON[id] ?? id
const membersOf = Map.groupBy(db.memberships, (m) => m.group_id)
const groupsOf = Map.groupBy(db.memberships, (m) => same(m.person_id))
const resultsOf = Map.groupBy(
  db.competitionResults.filter((r) => r.stage === "決勝"),
  (r) => r.entrant_id
)

const label = (d: string) => {
  const [y, m, day] = d.split("-").map(Number)
  return `${y}年${m ? `${m}月` : ""}${day ? `${day}日` : ""}`
}

export type Ended = {
  id: string
  name: string
  from: number | null
  to: number
  // 解散日（分かっている桁まで）。年しか分からない組は、登録があれば発表日
  date: string
  members: { id: string; name: string }[]
  // 解散について登録した更新履歴
  note: string | null
  // 並べ替え用。日の分からない組は発表日を使う
  order: string
}

const noteOf = (g: Group) =>
  g.history?.find((h) => h.note.includes("解散")) ?? null
const toEnded = (g: Group, date: string): Ended => {
  const h = noteOf(g)
  return {
    id: `g:${g.id}`,
    name: g.name,
    from: g.formation_date ? yearOf(g.formation_date) : null,
    to: yearOf(date),
    date: date.length > 4 || !h ? label(date) : `${label(h.date)}発表`,
    members: (membersOf.get(g.id) ?? []).flatMap((m) => {
      const p = personById.get(m.person_id)
      return p ? [{ id: `p:${p.id}`, name: p.name }] : []
    }),
    note: h?.note ?? null,
    order: date.length > 4 ? date : (h?.date ?? date),
  }
}

export const ended = db.groups
  .filter((g) => g.dissolution_date && !EXCLUDED.has(g.id))
  .map((g) => toEnded(g, g.dissolution_date!))
  .toSorted(
    (a, b) =>
      b.to - a.to ||
      b.order.localeCompare(a.order) ||
      a.name.localeCompare(b.name, "ja")
  )
export const thisYear = ended.filter((e) => e.to === YEAR)
export const byYear = [...Map.groupBy(ended, (e) => e.to)]
export const PERIOD = { from: ended.at(-1)!.to, to: ended[0].to }

// 翌年以降の解散を発表した組。解散日が来るまではデータ上は活動中のまま
export const upcoming = db.groups
  .filter(
    (g) => !g.dissolution_date && /での解散を発表/.test(noteOf(g)?.note ?? "")
  )
  .map((g) => ({ id: `g:${g.id}`, name: g.name, note: noteOf(g)!.note }))

const rankLabel = (rank: number | null) =>
  rank === 1 ? "優勝" : rank === 2 ? "準優勝" : rank ? `${rank}位` : "決勝"
// 大会ごとの決勝の成績（「M-1グランプリ 2016年準優勝・2017年準優勝」）
const finalsText = (results: CompetitionResult[]) =>
  [...Map.groupBy(results, (r) => r.competition_name)]
    .map(
      ([c, rs]) =>
        `${c} ${rs
          .toSorted((a, b) => a.year - b.year)
          .map((r) => `${r.year}年${rankLabel(r.rank)}`)
          .join("・")}`
    )
    .join(" / ")

export const finalists = ranked(
  ended.flatMap((e) => {
    const rs = resultsOf.get(e.id) ?? []
    return rs.length
      ? [
          {
            ...node(e.id),
            value: rs.length,
            detail: `${e.to}年解散。${finalsText(rs)}`,
          },
        ]
      : []
  })
)

export const longest = ranked(
  ended.flatMap((e) =>
    e.from
      ? [
          {
            ...node(e.id),
            value: e.to - e.from,
            detail: `${e.from}年結成〜${e.to}年解散`,
          },
        ]
      : []
  )
)

export type Restart = {
  id: string
  name: string
  from: number
  // 解散後の、新しい組での決勝の成績。無ければ空
  finals: string
  best: number
  // 解散した組から移ってきた人
  people: { id: string; name: string; old: Ended }[]
}

// 解散後に組んだ（加入した）組ごとに、前の組をまとめる
const moves = ended.flatMap((old) =>
  (membersOf.get(old.id.slice(2)) ?? []).flatMap((m) => {
    const person = personById.get(m.person_id)
    if (!person) return []
    return (groupsOf.get(same(m.person_id)) ?? []).flatMap((x) => {
      const g = groupById.get(x.group_id)
      const joined = JOINED.has(`${m.person_id} ${x.group_id}`)
      return g &&
        g.formation_date &&
        `g:${g.id}` !== old.id &&
        x.status === "current" &&
        !g.dissolution_date &&
        (joined || yearOf(g.formation_date) >= old.to)
        ? [{ g, person: { id: `p:${person.id}`, name: person.name, old } }]
        : []
    })
  })
)
export const restarts: Restart[] = [...Map.groupBy(moves, (m) => m.g.id)]
  .map(([gid, ms]) => {
    const g = groupById.get(gid)!
    const people = ms.map((m) => m.person)
    const since = Math.min(...people.map((p) => p.old.to))
    const rs = (resultsOf.get(`g:${gid}`) ?? []).filter((r) => r.year >= since)
    return {
      id: `g:${gid}`,
      name: g.name,
      from: yearOf(g.formation_date!),
      finals: finalsText(rs),
      best: Math.min(...rs.map((r) => r.rank ?? 98), 99),
      // 同じ人が同名で重複登録されていても1回だけ出す
      people: people.filter(
        (p, i) =>
          people.findIndex(
            (x) => x.name === p.name && x.old.id === p.old.id
          ) === i
      ),
    }
  })
  .toSorted((a, b) => b.from - a.from || a.name.localeCompare(b.name, "ja"))
// 新しい組で賞レースの決勝に進んだ組。最高順位の高い順
export const comebacks = restarts
  .filter((r) => r.finals)
  .toSorted((a, b) => a.best - b.best || b.from - a.from)
