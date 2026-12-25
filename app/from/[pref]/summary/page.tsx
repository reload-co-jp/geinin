import Link from "next/link"
import { notFound } from "next/navigation"
import {
  FROM_NOTE,
  fromHref,
  fromStats,
  fromSummaryHref,
  prefectures,
} from "@/app/from/shared"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { InArticleAd } from "@/components/in-article-ad"
import { RaceSummary, summaryDescription } from "@/components/race-summary"

type Props = { params: Promise<{ pref: string }> }

const bySlug = new Map(prefectures.map((p) => [p.slug, p]))

export const generateStaticParams = () =>
  prefectures.map((p) => ({ pref: p.slug }))

export const generateMetadata = async ({ params }: Props) => {
  const pref = bySlug.get((await params).pref)
  if (!pref) return {}
  const stats = fromStats(pref)
  return {
    title: `${pref.name}出身の芸人の賞レース成績・最高順位・ニュースまとめ`,
    description: summaryDescription(stats, `${pref.name}出身のお笑い芸人`),
    alternates: { canonical: fromSummaryHref(pref.slug) },
    ...(stats.finalists === 0 && { robots: { index: false, follow: true } }),
  }
}

const Page = async ({ params }: Props) => {
  const pref = bySlug.get((await params).pref)
  if (!pref) notFound()
  const i = prefectures.indexOf(pref)
  const [prev, next] = [prefectures[i - 1], prefectures[i + 1]]
  // 同じ地方のほかの都道府県。決勝進出者のいないまとめは noindex なので出さない
  const neighbors = prefectures.filter(
    (p) => p !== pref && p.region === pref.region && fromStats(p).finalists > 0
  )
  return (
    <div className="page">
      <Breadcrumbs
        items={[
          ["トップ", "/"],
          ["出身地別", "/from/"],
          [pref.name, fromHref(pref.slug)],
          ["成績・ニュースまとめ", fromSummaryHref(pref.slug)],
        ]}
      />
      <h1 className="page-title">
        {pref.name}出身の芸人の賞レース成績・ニュース
      </h1>
      <p className="lead">
        {FROM_NOTE}
        <Link href={fromHref(pref.slug)}>{pref.name}出身の芸人一覧</Link>
      </p>
      <InArticleAd />
      <RaceSummary stats={fromStats(pref)} people={pref.personIds} />
      {neighbors.length > 0 && (
        <section>
          <h2 className="section-title">{pref.region}のほかの県のまとめ</h2>
          <ul className="nd-chips">
            {neighbors.map((p) => (
              <li key={p.slug}>
                <Link className="chip" href={fromSummaryHref(p.slug)}>
                  {p.name}出身の芸人の成績
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <nav
        aria-label="ほかの都道府県のまとめ"
        style={{
          display: "flex",
          justifyContent: "space-between",
          fontSize: ".85rem",
        }}
      >
        {prev ? (
          <Link href={fromSummaryHref(prev.slug)}>← {prev.name}出身</Link>
        ) : (
          <span />
        )}
        {next && (
          <Link href={fromSummaryHref(next.slug)}>{next.name}出身 →</Link>
        )}
      </nav>
    </div>
  )
}

export default Page
