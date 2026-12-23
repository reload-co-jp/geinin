// 大会ごとの準決勝の記録（特集記事）。数字も名前も登録データから計算する
import {
  node,
  ranked,
  SEMI_PERIODS,
  semiEntries,
  type RankRow,
  type SemiEntry,
} from "@/app/ranking/shared"
import { db } from "@/lib/db"
import { SAME_ENTRANT } from "@/lib/semifinals"

// 上位 n 件。n 位と同じ値の行は切らずに含める
export const top = (rows: RankRow[], n: number) =>
  rows.length > n ? rows.filter((r) => r.value >= rows[n - 1].value) : rows

// 開催回の並び held の中で最も長く続いた年の列。開催のない年は途切れとみなさない
export const longestRun = (held: number[], years: Set<number>) => {
  let best: number[] = []
  let run: number[] = []
  for (const y of held) {
    run = years.has(y) ? [...run, y] : []
    if (run.length > best.length) best = run
  }
  return best
}

const build = (competition: string, race: string, short: string) => {
  const entries = semiEntries.filter((e) => e.competition_name === competition)
  const held = [...new Set(entries.map((e) => e.year))].toSorted(
    (a, b) => a - b
  )
  const acts = [...Map.groupBy(entries, (e) => e.id)].map(([id, es]) => {
    const sorted = es.toSorted((a, b) => a.year - b.year)
    return { id, es: sorted, finals: sorted.filter((e) => e.final) }
  })
  const until = (es: SemiEntry[], year: number) =>
    es.filter((e) => e.year <= year).length
  const list = (years: number[]) => years.join("・")
  const wins = db.competitionResults
    .filter(
      (r) =>
        r.competition_name === competition && r.stage === "決勝" && r.rank === 1
    )
    .map((r) => ({
      id: SAME_ENTRANT[r.entrant_id] ?? r.entrant_id,
      year: r.year,
    }))

  const counts = ranked(
    acts.map((a) => ({
      ...node(a.id),
      value: a.es.length,
      detail: `${list(a.es.map((e) => e.year))}${a.finals.length ? `（うち決勝進出${a.finals.length}回）` : ""}`,
    }))
  )
  const streaks = ranked(
    acts.map((a) => {
      const run = longestRun(held, new Set(a.es.map((e) => e.year)))
      return {
        ...node(a.id),
        value: run.length,
        detail: `${run[0]}〜${run.at(-1)}年`,
      }
    })
  )
  const noFinal = ranked(
    acts
      .filter((a) => !a.finals.length)
      .map((a) => ({
        ...node(a.id),
        value: a.es.length,
        detail: list(a.es.map((e) => e.year)),
      }))
  )
  const firstFinals = ranked(
    acts.flatMap((a) =>
      a.finals.length
        ? [
            {
              ...node(a.id),
              value: until(a.es, a.finals[0].year),
              detail: `準決勝初進出 ${a.es[0].year}年 → 初の決勝 ${a.finals[0].year}年`,
            },
          ]
        : []
    )
  )
  const firstYear = new Map(acts.map((a) => [a.id, a.es[0].year]))
  // 新しい年から
  const years = held.toReversed().map((year) => {
    const es = entries.filter((e) => e.year === year)
    const w = wins.find((x) => x.year === year)
    return {
      year,
      semi: es.length,
      final: es.filter((e) => e.final).length,
      // 第1回は全組が初進出なので数えない
      debut:
        year === held[0]
          ? null
          : es.filter((e) => firstYear.get(e.id) === year).length,
      champion: w && {
        ...node(w.id),
        nth: until(acts.find((a) => a.id === w.id)!.es, year),
      },
    }
  })

  return {
    slug: `${race}-semifinals`,
    href: `/tokushu/${race}-semifinals/`,
    race,
    competition,
    short,
    from: held[0],
    to: held.at(-1)!,
    held,
    total: acts.length,
    once: acts.filter((a) => a.es.length === 1).length,
    counts,
    streaks,
    noFinal,
    firstFinals,
    years,
  }
}

export type Article = ReturnType<typeof build>

const SHORT: Record<string, string> = { m1: "M-1", kok: "キングオブコント" }
export const articles = SEMI_PERIODS.filter((p) => SHORT[p.slug]).map((p) =>
  build(p.name, p.slug, SHORT[p.slug])
)
export const articleBySlug = new Map(articles.map((a) => [a.slug, a]))
export const articleTitle = (a: Article) =>
  `${a.short}準決勝の記録まとめ｜最多進出・連続進出・決勝未進出の常連（${a.from}〜${a.to}年）`
