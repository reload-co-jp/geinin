// 賞レースの決勝結果から集計するランキング（サーバー側の静的生成専用）。
// 決勝のランキングは登録済みの決勝結果（db.competitionResults の stage === "決勝"）だけを、
// 準決勝のランキングは全年の進出者がそろう3大会の準決勝以上の結果を数える。
// 結果を足せばビルドのたびに自動で更新される
import { agencyName, db, graph, semifinalsUnlinked } from "@/lib/db"
import { raceSlugs } from "@/lib/graph"
import { SAME_ENTRANT } from "@/lib/semifinals"

const finals = db.competitionResults.filter(
  (r) => r.stage === "決勝" && raceSlugs[r.competition_name]
)
const allYears = finals.map((r) => r.year)
export const PERIOD = {
  from: Math.min(...allYears),
  to: Math.max(...allYears),
}
// 大会ごとの集計期間（登録されている決勝の最初と最後の年）
export const COMPETITIONS = Object.keys(raceSlugs).flatMap((name) => {
  const ys = finals
    .filter((r) => r.competition_name === name)
    .map((r) => r.year)
  return ys.length
    ? [
        {
          name,
          slug: raceSlugs[name],
          from: Math.min(...ys),
          to: Math.max(...ys),
        },
      ]
    : []
})

export type RankRow = {
  rank: number
  id: string
  name: string
  photo: string | null
  value: number
  // 数字の内訳（「M-1 3回・KOC 2回」など）
  detail: string
}

// 同じ値は同じ順位にし、次の順位は人数分とばす（1, 2, 2, 4…）
export const ranked = (rows: Omit<RankRow, "rank">[]): RankRow[] => {
  const sorted = rows.toSorted(
    (a, b) => b.value - a.value || a.name.localeCompare(b.name, "ja")
  )
  return sorted.map((r, i) => ({
    ...r,
    rank:
      i > 0 && sorted[i - 1].value === r.value
        ? sorted.findIndex((x) => x.value === r.value) + 1
        : i + 1,
  }))
}

const breakdown = (rs: typeof finals, unit = "回") =>
  [...Map.groupBy(rs, (r) => r.competition_name)]
    .toSorted(([, a], [, b]) => b.length - a.length)
    .map(([c, xs]) => `${c} ${xs.length}${unit}`)
    .join("・")

// x: で始まる id は当サイトに登録のない名前
export const node = (id: string) => ({
  id,
  name: id.startsWith("x:") ? id.slice(2) : (graph.nodes.get(id)?.label ?? id),
  photo: graph.nodes.get(id)?.photo ?? null,
})

// 出場名義（コンビ・トリオ・ピン）ごとの決勝進出回数
const byEntrant = Map.groupBy(finals, (r) => r.entrant_id)
const entrantFinals = ranked(
  [...byEntrant].map(([id, rs]) => ({
    ...node(id),
    value: rs.length,
    detail: breakdown(rs),
  }))
)

// 出場名義ごとの優勝回数
const entrantWins = ranked(
  [...byEntrant].flatMap(([id, rs]) => {
    const wins = rs.filter((r) => r.rank === 1)
    return wins.length
      ? [
          {
            ...node(id),
            value: wins.length,
            detail: wins
              .toSorted((a, b) => a.year - b.year)
              .map((r) => `${r.competition_name}${r.year}`)
              .join("・"),
          },
        ]
      : []
  })
)

// 芸人個人の決勝進出回数。ピンでの出場と、所属した（元を含む）コンビ・グループでの出場を合算する
const personFinals = ranked(
  db.people.flatMap((p) => {
    const rs = [
      `p:${p.id}`,
      ...db.memberships
        .filter((m) => m.person_id === p.id)
        .map((m) => `g:${m.group_id}`),
    ].flatMap((id) => byEntrant.get(id) ?? [])
    if (!rs.length) return []
    const names = [...new Set(rs.map((r) => r.entrant_id))]
    return [
      {
        ...node(`p:${p.id}`),
        value: rs.length,
        detail:
          breakdown(rs) +
          (names.length > 1
            ? `（${names.map((id) => graph.nodes.get(id)?.label ?? id).join("・")}）`
            : ""),
      },
    ]
  })
)

// 事務所ごとの決勝進出のべ組数。所属は現在の登録で数える（出場当時の所属ではない）
const agencyFinals = ranked(
  [
    ...Map.groupBy(
      finals.filter((r) => graph.nodes.get(r.entrant_id)?.agencyId),
      (r) => graph.nodes.get(r.entrant_id)!.agencyId!
    ),
  ].map(([agencyId, rs]) => ({
    id: agencyId,
    name: agencyName(agencyId) ?? agencyId,
    photo: null,
    value: rs.length,
    detail: `${new Set(rs.map((r) => r.entrant_id)).size}組・優勝${rs.filter((r) => r.rank === 1).length}回`,
  }))
)

// 準決勝の進出者を全年そろえてある大会（M-1 は2011〜2014年、R-1 は2003年の開催なし）
const SEMI_COMPETITIONS = ["M-1グランプリ", "キングオブコント", "R-1グランプリ"]

export type SemiEntry = {
  id: string
  competition_name: string
  year: number
  final: boolean
}
// 出場名義・大会・年ごとに1件。決勝進出者は必ず準決勝を通っているので、準決勝の記録が無くても数える
export const semiEntries: SemiEntry[] = [
  ...Map.groupBy(
    [
      ...db.competitionResults
        .filter((r) => r.stage === "準決勝" || r.stage === "決勝")
        .map((r) => ({
          id: SAME_ENTRANT[r.entrant_id] ?? r.entrant_id,
          competition_name: r.competition_name,
          year: r.year,
          final: r.stage === "決勝",
        })),
      // 当サイトに登録のない名前。ページが無いのでリンクせず名前だけ出す
      ...semifinalsUnlinked.map((u) => ({
        id: `x:${u.name}`,
        competition_name: u.competition,
        year: u.year,
        final: false,
      })),
    ].filter((r) => SEMI_COMPETITIONS.includes(r.competition_name)),
    (r) => `${r.id} ${r.competition_name} ${r.year}`
  ).values(),
].map((rs) => ({ ...rs[0], final: rs.some((r) => r.final) }))

export const SEMI_PERIODS = SEMI_COMPETITIONS.map((name) => {
  const ys = semiEntries
    .filter((r) => r.competition_name === name)
    .map((r) => r.year)
  return {
    name,
    slug: raceSlugs[name],
    from: Math.min(...ys),
    to: Math.max(...ys),
  }
})
export const SEMI_PERIOD = {
  from: Math.min(...SEMI_PERIODS.map((p) => p.from)),
  to: Math.max(...SEMI_PERIODS.map((p) => p.to)),
}

// 1大会なら進出した年を、複数大会なら大会ごとの回数を内訳にする
const semiDetail = (rs: SemiEntry[], single: boolean) => {
  const finals = rs.filter((r) => r.final).length
  const main = single
    ? rs
        .map((r) => r.year)
        .toSorted((a, b) => a - b)
        .join("・")
    : [...Map.groupBy(rs, (r) => r.competition_name)]
        .toSorted(([, a], [, b]) => b.length - a.length)
        .map(([c, xs]) => `${c} ${xs.length}回`)
        .join("・")
  return finals ? `${main}（うち決勝進出${finals}回）` : main
}

const semiRanking = (
  entries: SemiEntry[],
  single: boolean,
  keep: (rs: SemiEntry[]) => boolean = () => true
) =>
  ranked(
    [...Map.groupBy(entries, (r) => r.id)]
      .filter(([, rs]) => keep(rs))
      .map(([id, rs]) => ({
        ...node(id),
        value: rs.length,
        detail: semiDetail(rs, single),
      }))
  )

export type Ranking = {
  slug: string
  // 何の結果から数えたか。期間・集計条件の表示を切り替える
  basis: "finals" | "semifinals"
  period: { from: number; to: number }
  // 対象の大会（description に使う）
  scope: string
  title: string
  // 何を数えたか（ページの冒頭と title・description に使う）
  lead: string
  unit: string
  rows: RankRow[]
  // 当サイトにページの無い出場者は null
  href: (row: RankRow) => string | null
}

export const entityHref = (r: { id: string }) =>
  r.id.startsWith("x:")
    ? null
    : r.id.startsWith("g:")
      ? `/groups/${r.id.slice(2)}/`
      : `/people/${r.id.slice(2)}/`

// 全件並べると数百行になるので、ページには上位だけを出す
export const RANKING_LIMIT = 100

const FINALS = {
  basis: "finals" as const,
  period: PERIOD,
  scope: `M-1グランプリ・キングオブコント・R-1グランプリなど${COMPETITIONS.length}大会の決勝結果`,
}
const SEMIFINALS = {
  basis: "semifinals" as const,
  period: SEMI_PERIOD,
  scope: `${SEMI_COMPETITIONS.join("・")}の準決勝進出者`,
  unit: "回",
  href: entityHref,
}

export const rankings: Ranking[] = [
  {
    slug: "finals",
    ...FINALS,
    title: "賞レース決勝進出回数ランキング",
    lead: "コンビ・トリオ・ピンの出場名義ごとに、賞レースの決勝に進んだ回数を数えています。",
    unit: "回",
    rows: entrantFinals,
    href: entityHref,
  },
  {
    slug: "wins",
    ...FINALS,
    title: "賞レース優勝回数ランキング",
    lead: "出場名義ごとに、賞レースの決勝で優勝した回数を数えています。",
    unit: "回",
    rows: entrantWins,
    href: entityHref,
  },
  {
    slug: "people",
    ...FINALS,
    title: "芸人別 賞レース決勝進出回数ランキング",
    lead: "芸人個人ごとに、ピンでの出場と所属した（解散・脱退したものを含む）コンビ・グループでの出場を合算して数えています。複数の名義で決勝に進んだ芸人は、括弧内に名義を並べています。",
    unit: "回",
    rows: personFinals,
    href: entityHref,
  },
  {
    slug: "agencies",
    ...FINALS,
    title: "事務所別 賞レース決勝進出ランキング",
    lead: "決勝に進んだのべ組数を、出場者の現在の所属事務所で数えています。出場当時の所属ではありません。",
    unit: "組",
    rows: agencyFinals,
    href: (r) => `/agencies/${r.id}/`,
  },
  {
    slug: "semifinals",
    ...SEMIFINALS,
    title: "賞レース準決勝進出回数ランキング",
    lead: "コンビ・トリオ・ピンの出場名義ごとに、M-1グランプリ・キングオブコント・R-1グランプリの準決勝に進んだ回数を合計しています。決勝に進んだ年も含みます。",
    rows: semiRanking(semiEntries, false),
  },
  {
    slug: "semifinals-no-final",
    ...SEMIFINALS,
    title: "決勝未進出の準決勝進出回数ランキング",
    lead: "M-1グランプリ・キングオブコント・R-1グランプリの決勝に、その名義で一度も進んでいない出場者を、3大会の準決勝に進んだ回数の多い順に並べています。解散した組や、現在は出場していない芸人も含みます。",
    rows: semiRanking(semiEntries, false, (rs) => rs.every((r) => !r.final)),
  },
  ...SEMI_PERIODS.map(({ name, slug, from, to }) => ({
    slug: `semifinals-${slug}`,
    ...SEMIFINALS,
    period: { from, to },
    scope: `${name}の準決勝進出者`,
    title: `${name} 準決勝進出回数ランキング`,
    lead: `${name}の準決勝に進んだ回数を出場名義ごとに数え、進出した年を添えています。決勝に進んだ年も含みます。`,
    rows: semiRanking(
      semiEntries.filter((r) => r.competition_name === name),
      true
    ),
  })),
]

export const rankingBySlug = new Map(rankings.map((r) => [r.slug, r]))
