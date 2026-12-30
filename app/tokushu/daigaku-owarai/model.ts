import { graph, groupsOfPerson, personById } from "@/lib/db"
import { CIRCLES, CONTESTS, ENTRIES, type Entry } from "./data"

export const HREF = "/tokushu/daigaku-owarai/"
export const TITLE =
  "大学生お笑い出身の芸人まとめ｜出身大学別・学年別の一覧と学生大会の歴代優勝"

// 学年（年度）。4月1日生まれまでは前の年度に入る
export const schoolYear = (birth: string) => {
  const [y, m, d] = birth.split("-").map(Number)
  return m > 4 || (m === 4 && d >= 2) ? y : y - 1
}

const toPerson = (e: Entry) => {
  const registered = e.who?.startsWith("p:")
    ? personById.get(e.who.slice(2))?.birth_date
    : null
  const birth = e.birth ?? registered ?? null
  return {
    ...e,
    label: e.act ? `${e.name}（${e.act}）` : e.name,
    univ: e.univ ?? CIRCLES[e.circles[0]][1],
    year: birth && /^\d{4}-\d{2}-\d{2}$/.test(birth) ? schoolYear(birth) : null,
    // 在籍した大学のサークルなら大学名を省き、他大学のサークルなら大学名から書く
    circle: e.circles
      .map((c, i) => {
        const [name, univ] = CIRCLES[c]
        const own = univ === (e.univ ?? CIRCLES[e.circles[0]][1])
        const full =
          own || name.startsWith(univ.replace("大学", ""))
            ? name
            : `${univ}${name}`
        // 期は先に書いたサークルのもの
        return i === 0 && e.term ? `${full} ${e.term}期` : full
      })
      .join("・"),
  }
}
export type Person = ReturnType<typeof toPerson>

const byAge = (a: Person, b: Person) =>
  (a.year ?? Infinity) - (b.year ?? Infinity) ||
  a.label.localeCompare(b.label, "ja")
export const people = ENTRIES.map(toPerson).toSorted(byAge)

// 人数の多い順。1人だけの大学も含む
export const byUniv = [...Map.groupBy(people, (p) => p.univ)]
  .map(([univ, ps]) => ({ univ, people: ps }))
  .toSorted(
    (a, b) =>
      b.people.length - a.people.length || a.univ.localeCompare(b.univ, "ja")
  )
// 大学ごとの節を立てるのは3人以上。残りは1つの表にまとめる
export const major = byUniv.filter((u) => u.people.length >= 3)
export const minor = byUniv.filter((u) => u.people.length < 3)

// 若い学年から
export const byYear = [...Map.groupBy(people, (p) => p.year)]
  .flatMap(([year, ps]) => (year === null ? [] : [{ year, people: ps }]))
  .toSorted((a, b) => b.year - a.year)
export const unknownYear = people.filter((p) => p.year === null)
export const peak = byYear.toSorted(
  (a, b) => b.people.length - a.people.length
)[0]

// 在籍した大学とは別の大学のサークルに入っていた人
export const intercollege = people.filter(
  (p) => p.univ !== CIRCLES[p.circles[0]][1]
)

// 大会を通した優勝回数。合同チームはそれぞれの大学に数える
export const winCounts = [
  ...Map.groupBy(
    CONTESTS.flatMap((c) =>
      c.wins.flatMap(([, , circle]) =>
        circle.split("・").map((s) => s.match(/^.+?大学/)![0])
      )
    ),
    (u) => u
  ),
]
  .map(([univ, xs]) => ({ univ, count: xs.length }))
  .toSorted((a, b) => b.count - a.count)

export const topPhotos = [
  "g:reiwaroman",
  "g:shinkujessica",
  "g:lalande",
  "g:y7031",
].filter((id) => graph.nodes.get(id)?.photo)

// 本人のページと、所属する組のページに入口を出す
export const featured = new Set(
  people.flatMap((p) =>
    p.who
      ? [
          p.who,
          ...(groupsOfPerson.get(p.who.slice(2)) ?? [])
            .filter(
              (m) =>
                p.act &&
                graph.nodes.get(`g:${m.group_id}`)?.label ===
                  p.act.replace(/^元/, "")
            )
            .map((m) => `g:${m.group_id}`),
        ]
      : []
  )
)
