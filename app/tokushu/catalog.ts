// 特集記事の一覧。トップの紹介・/tokushu/・サイトマップで共用する。
// 記事を足したらここにも載せる（載せ忘れは catalog.test.ts で検出する）
import { articles, articleTitle } from "@/app/tokushu/[slug]/model"
import { feature as business } from "@/app/tokushu/business/data"
import * as allzatsu from "@/app/tokushu/allzatsu/model"
import * as daigaku from "@/app/tokushu/daigaku-owarai/model"
import * as dattai from "@/app/tokushu/dattai/model"
import * as ageGap from "@/app/tokushu/age-gap/model"
import type { Feature } from "@/app/tokushu/feature"
import { feature as fushoji } from "@/app/tokushu/fushoji/data"
import * as height from "@/app/tokushu/height/model"
import { feature as kaimei } from "@/app/tokushu/kaimei/data"
import * as kaisan from "@/app/tokushu/kaisan/model"
import { RESULT } from "@/app/tokushu/m1-2026/data"
import * as judges from "@/app/tokushu/m1-judges/model"
import * as noFinals from "@/app/tokushu/no-finals/model"
import * as omoshiroso from "@/app/tokushu/omoshiroso-2027/model"
import * as lastYear from "@/app/tokushu/m1-last-year/model"
import * as r1 from "@/app/tokushu/r1-2027/model"
import * as radio from "@/app/tokushu/radio/model"
import { PROGRAMS as radioPrograms } from "@/app/tokushu/radio/data"
import { feature as raceUnits } from "@/app/tokushu/race-units/data"
import { leaders } from "@/app/tokushu/shared"
import * as smallRaces from "@/app/tokushu/small-races/model"
import { talents } from "@/app/tokushu/talents/data"
import { feature as units } from "@/app/tokushu/units/data"
import { hrefOf, worksOf, type Kind } from "@/app/tokushu/works/model"
import { feature as youtube } from "@/app/tokushu/youtube/data"
import { smallRaces as smallRaceList, WINNER_IDS } from "@/data/small-races"
import { graph } from "@/lib/db"

export const CATEGORIES = [
  "賞レース",
  "コンビ・ユニット",
  "作品・仕事",
  "特技・容姿",
  "プロフィール",
] as const

export type CatalogItem = {
  href: string
  category: (typeof CATEGORIES)[number]
  title: string
  summary: string
  // 記事に登場する芸人の写真（最大3枚）。使わない記事は空
  photos: string[]
}

const faces = (ids: (string | null)[]) =>
  [
    ...new Set(ids.flatMap((id) => (id && graph.nodes.get(id)?.photo) || [])),
  ].slice(0, 3)
const name = (id: string) => graph.nodes.get(id)?.label ?? id
const heading = (title: string) => title.split("｜")[0]

const [champion, second, third] = RESULT.finalVotes.map((v) => v.nodeId)

const semifinals = (race: string): CatalogItem[] =>
  articles
    .filter((a) => a.race === race)
    .map((a) => ({
      href: a.href,
      category: "賞レース",
      title: heading(articleTitle(a)),
      summary: `準決勝に進んだ全${a.total}組を集計。最多進出は${leaders(a.counts)}の${a.counts[0].value}回。`,
      photos: faces(a.counts.map((r) => r.id)),
    }))

const fromFeature = (
  f: Feature,
  category: CatalogItem["category"]
): CatalogItem => ({
  href: f.href,
  category,
  title: heading(f.title),
  summary: f.lead,
  photos: faces(f.sections.flatMap((s) => s.entries.flatMap((e) => e.who))),
})

const works = (kind: Kind, title: string, summary: string): CatalogItem => ({
  href: hrefOf(kind),
  category: "作品・仕事",
  title,
  summary,
  photos: faces(worksOf(kind).flatMap((w) => w.by)),
})

// 並び順がそのまま紹介の順。先頭の2本はトップで大きく見せる
export const catalog: CatalogItem[] = [
  {
    href: "/tokushu/m1-2026/",
    category: "賞レース",
    title: `M-1グランプリ2026 優勝は${name(champion)}`,
    summary: `${name(second)}、${name(third)}との最終決戦を${RESULT.finalVotes[0].votes}票で制した。決勝10組の順位と得点、優勝予想の答え合わせまで。`,
    photos: faces([champion, second, third]),
  },
  {
    href: omoshiroso.HREF,
    category: "賞レース",
    title: heading(omoshiroso.TITLE),
    summary: `2026年12月31日23時45分から放送。出演${omoshiroso.cast.length}組のプロフィールと賞レース成績、優勝予想、歴代優勝者を紹介。`,
    photos: faces(
      [...omoshiroso.picks, ...omoshiroso.cast].map((c) => c.nodeId)
    ),
  },
  {
    href: allzatsu.HREF,
    category: "賞レース",
    title: heading(allzatsu.TITLE),
    summary: `${allzatsu.champion.year}年のネタバトルは${allzatsu.champion.winner}が優勝。1996年からの歴代優勝者・準優勝と、歴代の司会、ルールの変遷。`,
    photos: faces(allzatsu.finalists.map((a) => a.id)),
  },
  {
    href: daigaku.HREF,
    category: "プロフィール",
    title: heading(daigaku.TITLE),
    summary: `大学のお笑いサークルや落研からプロになった${daigaku.people.length}人を、大学別と学年別に整理。最多は${daigaku.byUniv[0].univ}の${daigaku.byUniv[0].people.length}人。`,
    photos: faces(daigaku.topPhotos),
  },
  {
    href: radio.HREF,
    category: "作品・仕事",
    title: heading(radio.TITLE),
    summary: `芸人がパーソナリティを務めるレギュラー番組${radioPrograms.length}本を、放送局別と曜日別に整理。オールナイトニッポンやJUNKから大阪・名古屋の番組まで。`,
    photos: faces(radio.topPhotos),
  },
  {
    href: r1.HREF,
    category: "賞レース",
    title: heading(r1.TITLE),
    summary: `予選の日程、賞金、シードの条件と、過去3大会の成績から見た優勝候補。成績の最上位は${leaders(r1.contenders)}。`,
    photos: faces(r1.contenders.map((c) => c.id)),
  },
  {
    href: judges.HREF,
    category: "賞レース",
    title: heading(judges.TITLE),
    summary: `2001年から${judges.LATEST}年までの審査員${judges.counts.length}人。最多は${leaders(judges.counts)}の${judges.counts[0].value}回。`,
    photos: faces(judges.editions[0].judges.map((j) => j.id)),
  },
  {
    href: lastYear.HREF,
    category: "賞レース",
    title: heading(lastYear.TITLE),
    summary: `${lastYear.next
      .filter((a) => a.finals.length)
      .map((a) => a.name)
      .join(
        "、"
      )}など、2027年が最後の挑戦になる見込みの${lastYear.next.length}組の成績。準決勝進出組のラストイヤー早見表も。`,
    photos: faces(lastYear.next.map((a) => a.id)),
  },
  ...talents.map((f) => fromFeature(f, "特技・容姿")),
  {
    href: height.HREF,
    category: "プロフィール",
    title: heading(height.TITLE),
    summary: `吉本興業の公式プロフィールに身長が載る${height.talents.length.toLocaleString()}人を集計。高い順・低い順と、最大${height.gaps[0].value}cm差のコンビ。`,
    photos: faces(height.tallFinalists.map((r) => r.id)),
  },
  {
    href: ageGap.HREF,
    category: "プロフィール",
    title: heading(ageGap.TITLE),
    summary: `生年月日の分かるコンビ${ageGap.pairs.length.toLocaleString()}組を集計。決勝経験コンビの最大は${leaders(ageGap.finalistGaps)}の${ageGap.finalistGaps[0].value}歳差。同い年コンビも。`,
    photos: faces(ageGap.finalistGaps.map((r) => r.id)),
  },
  {
    href: noFinals.HREF,
    category: "賞レース",
    title: heading(noFinals.TITLE),
    summary: `M-1、キングオブコント、R-1の決勝にまだ進んでいない準決勝の常連たち。最多は${leaders(noFinals.counts)}の${noFinals.counts[0].value}回。`,
    photos: faces(noFinals.counts.map((r) => r.id)),
  },
  fromFeature(raceUnits, "賞レース"),
  fromFeature(units, "コンビ・ユニット"),
  fromFeature(kaimei, "コンビ・ユニット"),
  {
    href: kaisan.HREF,
    category: "コンビ・ユニット",
    title: heading(kaisan.TITLE),
    summary: `${kaisan.YEAR}年は${kaisan.thisYear.length}組が解散（予定を含む）。年ごとの一覧と、解散後に組んだ新しいコンビ。`,
    photos: faces(
      [...kaisan.finalists, ...kaisan.comebacks, ...kaisan.restarts].map(
        (r) => r.id
      )
    ),
  },
  works(
    "songs",
    "お笑い芸人が出した曲まとめ",
    "オリコン1位のヒット曲から、紅白歌合戦に歌手として出場した芸人まで。"
  ),
  fromFeature(youtube, "作品・仕事"),
  fromFeature(business, "作品・仕事"),
  ...semifinals("m1"),
  ...semifinals("kok"),
  {
    href: smallRaces.HREF,
    category: "賞レース",
    title: heading(smallRaces.TITLE),
    summary: `番組の企画や芸人の発案で生まれた${smallRaceList.length}大会の成り立ちとルール。`,
    photos: faces(
      smallRaces.latest.flatMap((l) =>
        l.edition.winners.map((w) => WINNER_IDS[w])
      )
    ),
  },
  {
    href: dattai.HREF,
    category: "コンビ・ユニット",
    title: heading(dattai.TITLE),
    summary: `コンビやトリオを離れた${dattai.left.length}人と、残った組のその後。`,
    photos: faces(dattai.left.map((l) => l.group.id)),
  },
  works(
    "movies",
    "お笑い芸人が出演した映画まとめ",
    "主演作、映画賞の受賞作、芸人が監督した作品と2026年の新作。"
  ),
  works(
    "dramas",
    "お笑い芸人が出演したドラマまとめ",
    "主演作から朝ドラ、大河ドラマまで、役名とともに紹介。"
  ),
  // 不利益な情報を扱う記事なので、当事者の写真を入口に使わない
  { ...fromFeature(fushoji, "作品・仕事"), photos: [] },
]
