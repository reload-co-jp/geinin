import { best } from "@/app/tokushu/omoshiroso-2027/model"
import { smallRaces, WINNER_IDS } from "@/data/small-races"
import { graph, resultsOf } from "@/lib/db"
import { nodeHref, raceId, raceSlugs } from "@/lib/graph"
import { nodeOfTvName } from "@/lib/node-of-name"
import { ENTRANTS, FINALISTS, RUNNERS_UP } from "./data"

export const HREF = "/tokushu/allzatsu/"
export const TITLE =
  "オールザッツ漫才まとめ｜歴代優勝者・準優勝・司会と2026年の結果"

export const idOf = (name: string) => WINNER_IDS[name] ?? nodeOfTvName(name)

// 新しい順
export const editions = smallRaces
  .find((r) => r.id === "allzatsu")!
  .editions.map((e) => ({
    label: e.label,
    year: e.year!,
    winner: e.winners[0],
    second: RUNNERS_UP[e.label],
  }))
  .toReversed()

export const champion = editions[0]

// 優勝・準優勝を2回以上経験した人・組
export const repeaters = [
  ...Map.groupBy(
    editions.flatMap((e) => [
      { name: e.winner, label: e.label, win: true },
      { name: e.second, label: e.label, win: false },
    ]),
    (x) => x.name
  ),
]
  .map(([name, xs]) => ({
    name,
    wins: xs.filter((x) => x.win).map((x) => x.label),
    seconds: xs.filter((x) => !x.win).map((x) => x.label),
    count: xs.length,
  }))
  .filter((r) => r.count > 1)
  .toSorted((a, b) => b.count - a.count || b.wins.length - a.wins.length)

// 優勝した翌年以降に、登録のある主要な大会でも優勝した人・組。
// 個人で優勝した人は、コンビでの優勝も含む
export const stepped = [...Map.groupBy(editions, (e) => e.winner)]
  .flatMap(([name, es]) => {
    const id = idOf(name)
    const year = Math.min(...es.map((e) => e.year))
    const titles = id
      ? resultsOf(id)
          .filter(
            (r) =>
              r.stage === "決勝" &&
              r.rank === 1 &&
              r.year > year &&
              raceSlugs[r.competition_name]
          )
          .toSorted((a, b) => a.year - b.year)
          .map((r) => ({
            label: `${r.competition_name}${r.year}`,
            href: nodeHref(raceId(r.competition_name, r.year)),
            as:
              r.entrant_id === id
                ? null
                : (graph.nodes.get(r.entrant_id)?.label ?? null),
          }))
      : []
    return titles.length ? [{ name, year, titles }] : []
  })
  .toSorted((a, b) => b.year - a.year)

const act = (name: string) => {
  const id = idOf(name)
  return {
    name,
    id,
    photo: (id && graph.nodes.get(id)?.photo) || null,
    best: id ? best(resultsOf(id)) : "",
  }
}
export type Act = ReturnType<typeof act>
export const finalists = FINALISTS.map(act)
export const others = ENTRANTS.filter((n) => !FINALISTS.includes(n)).map(act)

// この記事に優勝・準優勝か2026年の出場者として載る人・組
export const featured = new Set(
  [...editions.flatMap((e) => [e.winner, e.second]), ...ENTRANTS].flatMap(
    (n) => idOf(n) ?? []
  )
)
