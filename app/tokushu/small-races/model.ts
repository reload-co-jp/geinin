import { entityHref } from "@/app/ranking/shared"
import {
  smallRaces,
  WINNER_IDS,
  type SmallRaceEdition,
  type SmallRaceKind,
} from "@/data/small-races"
import { graph, resultsOf } from "@/lib/db"
import { nodeHref, raceId, raceSlugs } from "@/lib/graph"

export const HREF = "/tokushu/small-races/"
export const RESULTS_HREF = "/races/small/"
export const TITLE =
  "小さな賞レース特集｜番組企画・芸人発・単発のお笑い大会まとめ"
export const RESULTS_TITLE =
  "小さな賞レースの結果まとめ｜番組企画・芸人発・単発大会の歴代優勝者"

export const KINDS: { kind: SmallRaceKind; title: string }[] = [
  { kind: "program", title: "番組の中で決まる大会" },
  { kind: "comedian", title: "芸人が仕掛けた大会" },
  { kind: "oneoff", title: "単発の大会・始まったばかりの大会" },
  { kind: "newcomer", title: "若手・事務所・ジャンル別の大会" },
]

export const byKind = KINDS.map((k) => ({
  ...k,
  races: smallRaces.filter((r) => r.kind === k.kind),
}))

export const winnerHref = (name: string) =>
  WINNER_IDS[name] ? entityHref({ id: WINNER_IDS[name] }) : null

export const winnerPhoto = (name: string) =>
  graph.nodes.get(WINNER_IDS[name])?.photo ?? null

// 1組のユニットは ×、同時優勝は ・ でつなぐ
export const separator = (e: SmallRaceEdition) => (e.unit ? "×" : "・")

const wins = smallRaces.flatMap((race) =>
  race.editions.flatMap((edition) =>
    edition.winners.map((name) => ({ name, race, edition }))
  )
)
export const editionCount = smallRaces.reduce(
  (n, r) => n + r.editions.length,
  0
)

export const YEAR = Math.max(...wins.map((w) => w.edition.year ?? 0))
export const latest = smallRaces.flatMap((race) =>
  race.editions
    .filter((e) => e.year === YEAR && e.winners.length)
    .map((edition) => ({ race, edition }))
)

// 2つ以上の大会で優勝した人・組。同じ大会での連覇だけなら含めない
// 登録のない名前は、同名の別の組と区別できないので含めない
export const multi = [...Map.groupBy(wins, (w) => w.name)]
  .map(([name, ws]) => ({
    name,
    count: ws.length,
    races: [...Map.groupBy(ws, (w) => w.race)].map(([race, xs]) => ({
      race,
      labels: xs.map((x) => x.edition.label),
    })),
  }))
  .filter((m) => WINNER_IDS[m.name] && m.races.length > 1)
  .toSorted((a, b) => b.count - a.count || a.name.localeCompare(b.name, "ja"))

// 小さな大会で優勝した翌年以降に、登録のある主要な大会でも優勝した人・組。
// 同じ年は前後が分からないので含めない
export const stepped = [...Map.groupBy(wins, (w) => w.name)]
  .flatMap(([name, ws]) => {
    const id = WINNER_IDS[name]
    const first = ws
      .filter((w) => w.edition.year)
      .toSorted((a, b) => a.edition.year! - b.edition.year!)[0]
    if (!id || !first) return []
    const next = resultsOf(id)
      .filter(
        (r) =>
          r.stage === "決勝" &&
          r.rank === 1 &&
          r.year > first.edition.year! &&
          raceSlugs[r.competition_name]
      )
      .toSorted((a, b) => a.year - b.year)[0]
    return next
      ? [
          {
            name,
            race: first.race,
            year: first.edition.year!,
            big: `${next.competition_name}${next.year}`,
            bigYear: next.year,
            bigHref: nodeHref(raceId(next.competition_name, next.year)),
            // 別の名義で優勝したときだけ名前を添える
            as:
              next.entrant_id === id
                ? null
                : (graph.nodes.get(next.entrant_id)?.label ?? null),
          },
        ]
      : []
  })
  .toSorted((a, b) => b.bigYear - a.bigYear || b.year - a.year)
