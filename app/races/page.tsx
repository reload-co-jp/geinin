import Link from "next/link"
import { FC } from "react"
import { races, Schedule, Years } from "@/app/races/shared"
import { FinalsView, YearData } from "@/components/finals-view"
import { InArticleAd } from "@/components/in-article-ad"
import { prelimYears } from "@/app/m1/shared"
import { SmallRacesLink } from "@/app/tokushu/small-races/parts"

export const metadata = {
  title: "賞レース",
  description:
    "M-1・キングオブコント・R-1・THE SECONDなど賞レースの開催時期と歴代決勝進出者",
  alternates: { canonical: "/races/" },
}

// 年ごとに、その年の各大会の決勝進出者を順位順（不明は末尾）に並べる
const byYear: YearData[] = [
  ...new Set(races.flatMap((r) => r.years.map((y) => y.year))),
]
  .sort((a, b) => b - a)
  .map((year) => ({
    year,
    races: races.flatMap((r) => {
      const y = r.years.find((y) => y.year === year)
      return y
        ? [
            {
              name: r.name,
              href: y.href,
              entries: r.rows
                .filter((g) => g.byYear.has(year))
                .map(({ id, name, href, photo, byYear }) => ({
                  id,
                  name,
                  href,
                  photo,
                  rank: byYear.get(year) ?? null,
                }))
                .sort((a, b) => (a.rank ?? Infinity) - (b.rank ?? Infinity)),
            },
          ]
        : []
    }),
  }))

const Page: FC = () => (
  <div className="page">
    <h1 className="page-title">賞レース</h1>
    <h3 style={{ fontSize: "1rem" }}>開催時期</h3>
    <p className="lead">例年の目安です。年によって前後します。</p>
    <Schedule />
    {prelimYears.length > 0 && (
      <p className="lead">
        M-1グランプリの予選（1回戦〜準決勝）の出場コンビ:{" "}
        {prelimYears.map((y, i) => (
          <span key={y}>
            {i > 0 && "・"}
            <Link href={`/m1/${y}/`}>{y}年</Link>
          </span>
        ))}
      </p>
    )}
    <InArticleAd />
    <h3 style={{ fontSize: "1rem" }}>小さな賞レース</h3>
    <p className="lead">
      30-1グランプリや山-1グランプリなど、番組の企画・芸人発・単発の大会は
      <Link href="/races/small/">小さな賞レースの結果まとめ</Link>
      にあります。年末の「オールザッツ漫才」は
      <Link href="/tokushu/allzatsu/">歴代優勝者と2026年の結果</Link>
      をまとめています。
    </p>
    <SmallRacesLink />
    <h3 style={{ fontSize: "1rem" }}>歴代決勝</h3>
    <p className="lead">
      登録済みの決勝結果のみ表示しています。大会名から出場者ごとの遍歴表を開けます。
      大会をまたいだ決勝・準決勝の進出回数や優勝回数は
      <Link href="/ranking/">賞レースのランキング</Link>にまとめています。
    </p>
    <FinalsView
      years={byYear}
      byCompetition={races.map((r) => (
        <section key={r.slug} className="rc-panel rc-race">
          <h4>
            <Link href={`/races/${r.slug}/`}>{r.name}</Link>{" "}
            <span className="sticker" data-tone="plain">
              {r.years.length}回
            </span>
          </h4>
          {/* ponytail: 直近のみ。全年は大会ページで見る */}
          <Years years={r.years.slice(0, 3)} />
          <Link href={`/races/${r.slug}/`} className="rc-more">
            歴代すべて・記録を見る →
          </Link>
        </section>
      ))}
    />
  </div>
)

export default Page
