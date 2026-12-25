import Link from "next/link"
import { notFound } from "next/navigation"
import {
  AGE_NOTE,
  ageOf,
  ageStats,
  ageSummaryHref,
  css,
  Names,
  years,
} from "@/app/age/shared"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { CrossLinks } from "@/components/cross-links"
import { InArticleAd } from "@/components/in-article-ad"
import { Pager } from "@/components/pager"
import { SummaryLink } from "@/components/race-summary"
import { extraPages, pageHref, pageSlice, pageTitle } from "@/lib/paging"

export const AGE_PAGE_SIZE = 300

const byYear = new Map(years)

export const ageTotal = (year: string) => byYear.get(Number(year))?.length ?? 0

export const ageExtraPages = () =>
  years.flatMap(([y, ps]) =>
    extraPages(ps.length, AGE_PAGE_SIZE).map((n) => ({ year: String(y), n }))
  )

export const ageMetadata = (year: string, page: number) => {
  const ps = byYear.get(Number(year))
  if (!ps) return {}
  const age = ageOf(Number(year))
  return {
    // 「〇〇 同い年」「1990年生まれ 芸人」のような検索語に合わせ、主な芸人名も添える
    title: pageTitle(
      `${year}年生まれ（${age}歳）の芸人一覧・同い年${ps.length}人`,
      page
    ),
    description: `${page > 1 ? `${page}ページ目。` : ""}${year}年生まれ・今年${age}歳になるお笑い芸人${ps.length}人の一覧。${pageSlice(
      ps,
      AGE_PAGE_SIZE,
      page
    )
      .slice(0, 8)
      .map((p) => p.label)
      .join("・")}${ps.length > 8 ? "ほか" : ""}。誕生日も掲載`,
    alternates: { canonical: pageHref(`/age/${year}/`, page) },
  }
}

export const AgeView = ({ year, page }: { year: string; page: number }) => {
  const y = Number(year)
  const ps = byYear.get(y)
  if (!ps) notFound()
  const i = years.findIndex(([v]) => v === y)
  // years は若い順。前（←）を年上、次（→）を年下にする
  const [older, younger] = [years[i + 1]?.[0], years[i - 1]?.[0]]
  const base = `/age/${y}/`
  const pager = (
    <Pager base={base} page={page} total={ps.length} size={AGE_PAGE_SIZE} />
  )
  return (
    <div className="page">
      <style>{css}</style>
      <Breadcrumbs
        items={[
          ["トップ", "/"],
          ["年齢別", "/age/"],
          [`${y}年生まれ`, base],
          ...(page > 1
            ? ([[`${page}ページ目`, pageHref(base, page)]] as [
                string,
                string,
              ][])
            : []),
        ]}
      />
      <h1 className="page-title">
        {y}年生まれ（{ageOf(y)}歳）の芸人
        <span style={{ color: "var(--muted)", fontWeight: "normal" }}>
          {" "}
          {ps.length.toLocaleString()}人{page > 1 && `（${page}ページ目）`}
        </span>
      </h1>
      <p className="lead">
        賞レース成績や共演の多い順に並べています。{AGE_NOTE}
      </p>
      <SummaryLink
        stats={ageStats(y, ps)}
        href={ageSummaryHref(y)}
        name={`${y}年生まれの芸人`}
      />
      <InArticleAd />
      {pager}
      <Names ps={pageSlice(ps, AGE_PAGE_SIZE, page)} />
      {pager}
      {page === 1 && (
        <CrossLinks
          name={`${y}年生まれの芸人`}
          ids={ps.map((p) => p.id)}
          exclude={["age"]}
        />
      )}
      <nav
        style={{
          display: "flex",
          justifyContent: "space-between",
          fontSize: ".85rem",
        }}
      >
        {older ? (
          <Link href={`/age/${older}/`}>
            ← {older}年生まれ（{ageOf(older)}歳）
          </Link>
        ) : (
          <span />
        )}
        {younger && (
          <Link href={`/age/${younger}/`}>
            {younger}年生まれ（{ageOf(younger)}歳） →
          </Link>
        )}
      </nav>
    </div>
  )
}
