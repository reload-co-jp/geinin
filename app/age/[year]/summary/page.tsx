import Link from "next/link"
import { notFound } from "next/navigation"
import {
  ageOf,
  ageStats,
  ageSummaryHref,
  samePersonIds,
  years,
} from "@/app/age/shared"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { InArticleAd } from "@/components/in-article-ad"
import { RaceSummary, summaryDescription } from "@/components/race-summary"

type Props = { params: Promise<{ year: string }> }

const byYear = new Map(years)

export const generateStaticParams = () =>
  years.map(([y]) => ({ year: String(y) }))

export const generateMetadata = async ({ params }: Props) => {
  const y = Number((await params).year)
  const ps = byYear.get(y)
  if (!ps) return {}
  const stats = ageStats(y, ps)
  return {
    title: `${y}年生まれ（${ageOf(y)}歳）の芸人の賞レース成績・最高順位・ニュースまとめ`,
    description: summaryDescription(stats, `${y}年生まれのお笑い芸人`),
    alternates: { canonical: ageSummaryHref(y) },
    ...(stats.finalists === 0 && { robots: { index: false, follow: true } }),
  }
}

const Page = async ({ params }: Props) => {
  const y = Number((await params).year)
  const ps = byYear.get(y)
  if (!ps) notFound()
  const i = years.findIndex(([v]) => v === y)
  // years は若い順。前（←）を年上、次（→）を年下にする
  const [older, younger] = [years[i + 1]?.[0], years[i - 1]?.[0]]
  // 前後3年。決勝進出者のいないまとめは noindex なので出さない
  const near = years.filter(
    ([v, xs]) =>
      v !== y && Math.abs(v - y) <= 3 && ageStats(v, xs).finalists > 0
  )
  return (
    <div className="page">
      <Breadcrumbs
        items={[
          ["トップ", "/"],
          ["年齢別", "/age/"],
          [`${y}年生まれ`, `/age/${y}/`],
          ["成績・ニュースまとめ", ageSummaryHref(y)],
        ]}
      />
      <h1 className="page-title">
        {y}年生まれ（{ageOf(y)}歳）の芸人の賞レース成績・ニュース
      </h1>
      <p className="lead">
        生年月日が分かる存命の芸人のみを対象に、年齢は今年の誕生日を迎えた時点で数えています。
        <Link href={`/age/${y}/`}>{y}年生まれの芸人一覧</Link>
      </p>
      <InArticleAd />
      <RaceSummary stats={ageStats(y, ps)} people={samePersonIds(ps)} />
      {near.length > 0 && (
        <section>
          <h2 className="section-title">近い世代のまとめ</h2>
          <ul className="nd-chips">
            {near.map(([v]) => (
              <li key={v}>
                <Link className="chip" href={ageSummaryHref(v)}>
                  {v}年生まれの芸人の成績
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <nav
        aria-label="ほかの生まれ年のまとめ"
        style={{
          display: "flex",
          justifyContent: "space-between",
          fontSize: ".85rem",
        }}
      >
        {older ? (
          <Link href={ageSummaryHref(older)}>← {older}年生まれ</Link>
        ) : (
          <span />
        )}
        {younger && (
          <Link href={ageSummaryHref(younger)}>{younger}年生まれ →</Link>
        )}
      </nav>
    </div>
  )
}

export default Page
