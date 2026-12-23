import { entityHref } from "@/app/ranking/shared"
import {
  smallRaces,
  WINNER_IDS,
  type SmallRace,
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

export const kindHref = (kind: SmallRaceKind) => `${HREF}${kind}/`

export const KINDS: {
  kind: SmallRaceKind
  title: string
  articleTitle: string
  intro: string
  outro: string
}[] = [
  {
    kind: "program",
    title: "番組の中で決まる大会",
    articleTitle: "番組から生まれたお笑い賞レース",
    intro:
      "バラエティ番組の一企画として始まり、恒例になった大会です。持ち時間を30秒に縮めたり、審査員を一般の人だけにしたりと、大きな大会ではできないルールが、普段と違う勝者を生みます。",
    outro:
      "番組の企画は、勝ち負けと同じくらい「見せ方」が大切にされます。床が抜ける、審査員が毎回入れ替わる、ウケないほうが勝つ。ルールそのものに笑いの仕掛けがあるのが、このジャンルの特徴です。",
  },
  {
    kind: "comedian",
    title: "芸人が仕掛けた大会",
    articleTitle: "芸人が仕掛けたお笑い賞レース",
    intro:
      "芸人自身が「この力を競わせたい」と考えて作った大会です。ツッコミや大喜利など、漫才やコントの大会では測りにくい技術に光を当てています。",
    outro:
      "作った芸人が審査やルールづくりにも深く関わるため、その人の笑いの考え方が大会にそのまま表れます。番組の企画では、山-1グランプリの月亭方正や「座王」の千原ジュニアも、審査や企画の中心を担っています。",
  },
  {
    kind: "oneoff",
    title: "単発の大会・始まったばかりの大会",
    articleTitle: "単発・始まったばかりのお笑い賞レース",
    intro:
      "1回で終わった大会と、2024年以降に始まった大会です。2026年は、お金、漫談、王者の推薦と、テーマや条件を絞った大会が相次いで生まれました。",
    outro:
      "1回で終わった大会は、当時の流行や、大きな大会のルール変更を映す記録でもあります。始まったばかりの大会が翌年以降も続くかどうかは、まだ分かりません。",
  },
  {
    kind: "newcomer",
    title: "若手・事務所・ジャンル別の大会",
    articleTitle: "若手・事務所・ジャンル別のお笑い賞レース",
    intro:
      "出場できる芸歴や年齢、所属事務所、ネタの種類を絞った大会です。全国放送の決勝に進む前の芸人が、最初のタイトルをつかむ場にもなっています。",
    outro:
      "条件を絞ることで、大きな大会では早い段階で敗れてしまう芸人にも光が当たります。ここでの優勝から、M-1グランプリやキングオブコント、R-1グランプリの王者になった芸人もいます。",
  },
]

export const byKind = KINDS.map((k) => ({
  ...k,
  races: smallRaces.filter((r) => r.kind === k.kind),
}))

// 記事の中の、その大会の説明
export const raceHref = (r: SmallRace) => `${kindHref(r.kind)}#${r.id}`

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
