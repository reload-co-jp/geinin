import Link from "next/link"
import { notFound } from "next/navigation"
import {
  css,
  FROM_NOTE,
  fromHref,
  fromStats,
  fromSummaryHref,
  Names,
  prefectures,
} from "@/app/from/shared"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { CrossLinks } from "@/components/cross-links"
import { InArticleAd } from "@/components/in-article-ad"
import { Pager } from "@/components/pager"
import { SummaryLink } from "@/components/race-summary"
import { extraPages, pageHref, pageSlice, pageTitle } from "@/lib/paging"

export const FROM_PAGE_SIZE = 300

const bySlug = new Map(prefectures.map((p) => [p.slug, p]))

export const fromTotal = (slug: string) => bySlug.get(slug)?.people.length ?? 0

export const fromExtraPages = () =>
  prefectures.flatMap((p) =>
    extraPages(p.people.length, FROM_PAGE_SIZE).map((n) => ({
      pref: p.slug,
      n,
    }))
  )

export const fromMetadata = (slug: string, page: number) => {
  const pref = bySlug.get(slug)
  if (!pref) return {}
  const ps = pref.people
  return {
    // 「大阪 出身 芸人」のような検索語に合わせ、主な芸人名も添える
    title: pageTitle(`${pref.name}出身の芸人一覧（${ps.length}人）`, page),
    description: `${page > 1 ? `${page}ページ目。` : ""}${pref.name}出身のお笑い芸人${ps.length}人の一覧。${pageSlice(
      ps,
      FROM_PAGE_SIZE,
      page
    )
      .slice(0, 8)
      .map((p) => p.label)
      .join(
        "・"
      )}${ps.length > 8 ? "ほか" : ""}。賞レース成績や共演の多い順に掲載`,
    alternates: { canonical: pageHref(fromHref(slug), page) },
  }
}

export const FromView = ({ slug, page }: { slug: string; page: number }) => {
  const pref = bySlug.get(slug)
  if (!pref) notFound()
  const ps = pref.people
  const i = prefectures.indexOf(pref)
  const [prev, next] = [prefectures[i - 1], prefectures[i + 1]]
  const base = fromHref(slug)
  const pager = (
    <Pager base={base} page={page} total={ps.length} size={FROM_PAGE_SIZE} />
  )
  // 同じ地方のほかの都道府県
  const neighbors = prefectures.filter(
    (p) => p.region === pref.region && p.slug !== slug
  )
  return (
    <div className="page">
      <style>{css}</style>
      <Breadcrumbs
        items={[
          ["トップ", "/"],
          ["出身地別", "/from/"],
          [pref.name, base],
          ...(page > 1
            ? ([[`${page}ページ目`, pageHref(base, page)]] as [
                string,
                string,
              ][])
            : []),
        ]}
      />
      <h1 className="page-title">
        {pref.name}出身の芸人
        <span style={{ color: "var(--muted)", fontWeight: "normal" }}>
          {" "}
          {ps.length.toLocaleString()}人{page > 1 && `（${page}ページ目）`}
        </span>
      </h1>
      <p className="lead">
        賞レース成績や共演の多い順に並べています。{FROM_NOTE}
      </p>
      <SummaryLink
        stats={fromStats(pref)}
        href={fromSummaryHref(slug)}
        name={`${pref.name}出身の芸人`}
      />
      <InArticleAd />
      {pager}
      <Names ps={pageSlice(ps, FROM_PAGE_SIZE, page)} />
      {pager}
      {page === 1 && (
        <CrossLinks
          name={`${pref.name}出身の芸人`}
          ids={ps.map((p) => p.id)}
          exclude={["from"]}
        />
      )}
      {neighbors.length > 0 && (
        <nav
          aria-label={`${pref.region}のほかの都道府県`}
          style={{ display: "flex", flexWrap: "wrap", gap: ".5rem" }}
        >
          {neighbors.map((p) => (
            <Link key={p.slug} className="chip" href={fromHref(p.slug)}>
              {p.name}（{p.people.length.toLocaleString()}人）
            </Link>
          ))}
        </nav>
      )}
      <nav
        style={{
          display: "flex",
          justifyContent: "space-between",
          fontSize: ".85rem",
        }}
      >
        {prev ? (
          <Link href={fromHref(prev.slug)}>← {prev.name}出身</Link>
        ) : (
          <span />
        )}
        {next && <Link href={fromHref(next.slug)}>{next.name}出身 →</Link>}
      </nav>
    </div>
  )
}
