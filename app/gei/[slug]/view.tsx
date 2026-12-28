import Link from "next/link"
import { notFound } from "next/navigation"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { CrossLinks } from "@/components/cross-links"
import { InArticleAd } from "@/components/in-article-ad"
import { Pager } from "@/components/pager"
import { Photo } from "@/components/photo"
import { GEI_HREF, geiHref, geiTagBySlug } from "@/lib/gei-tags"
import { nodeHref } from "@/lib/graph"
import { pageHref, pageSlice, pageTitle } from "@/lib/paging"
import { GEI_PAGE_SIZE, geiPageBySlug, geiPages } from "../model"

export const geiMetadata = (slug: string, page: number) => {
  const t = geiPageBySlug.get(slug)
  if (!t) return {}
  const members = pageSlice(t.members, GEI_PAGE_SIZE, page)
  return {
    title: pageTitle(
      `${t.label}の芸人一覧｜${t.label}をするお笑い芸人・コンビ${t.members.length}組`,
      page
    ),
    description: `${page > 1 ? `${page}ページ目。` : ""}${t.label}をするお笑い芸人・コンビ${t.members.length}組の一覧。${members
      .slice(0, 8)
      .map((m) => m.name)
      .join("・")}${members.length > 8 ? "ほか" : ""}`,
    alternates: { canonical: pageHref(geiHref(slug), page) },
  }
}

const css = `
.gei { list-style: none; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 14rem), 1fr)); gap: .7rem .8rem; }
.gei li { display: flex; gap: .5rem; align-items: flex-start; }
.gei li > span { min-width: 0; overflow-wrap: anywhere; }
.gei small { display: block; color: var(--muted); font-size: .75rem; }
`

export const GeiView = ({ slug, page }: { slug: string; page: number }) => {
  const t = geiPageBySlug.get(slug)
  if (!t) notFound()
  const base = geiHref(slug)
  const pager = (
    <Pager
      base={base}
      page={page}
      total={t.members.length}
      size={GEI_PAGE_SIZE}
    />
  )
  return (
    <div className="page">
      <style>{css}</style>
      <Breadcrumbs
        items={[
          ["トップ", "/"],
          ["芸の種類別", GEI_HREF],
          [t.label, base],
          ...(page > 1
            ? ([[`${page}ページ目`, pageHref(base, page)]] as [
                string,
                string,
              ][])
            : []),
        ]}
      />
      <h1 className="page-title">
        {t.label}の芸人
        <span style={{ color: "var(--muted)", fontWeight: "normal" }}>
          {" "}
          {t.members.length.toLocaleString()}組
          {page > 1 && `（${page}ページ目）`}
        </span>
      </h1>
      <p className="lead">
        {t.about}
        賞レースの出場記録、公式プロフィール、Wikipediaの記載から{t.label}
        をすると分かる芸人・コンビを、賞レース成績や共演の多い順に並べています（特技欄だけが根拠の芸人は後ろ）。根拠は各芸人のページに載せています。
      </p>
      <ul className="nd-chips">
        {geiPages
          .filter((x) => x !== t)
          .map((x) => (
            <li key={x.slug}>
              <Link className="chip" href={geiHref(x.slug)}>
                {x.label}
                <small>{x.members.length.toLocaleString()}組</small>
              </Link>
            </li>
          ))}
      </ul>
      <InArticleAd />
      {pager}
      <ul className="gei">
        {pageSlice(t.members, GEI_PAGE_SIZE, page).map((m) => (
          <li key={m.id}>
            <Photo src={m.photo} size={40} />
            <span>
              <Link href={nodeHref(m.id)} prefetch={false}>
                {m.name}
              </Link>
              {m.sub && <small>{m.sub}</small>}
              {m.gei.length > 1 && (
                <small>
                  {m.gei.map((s) => geiTagBySlug.get(s)!.label).join("・")}
                </small>
              )}
            </span>
          </li>
        ))}
      </ul>
      {pager}
      {page === 1 && (
        <CrossLinks
          name={`${t.label}の芸人`}
          ids={t.members.map((m) => m.id)}
          exclude={["gei"]}
        />
      )}
    </div>
  )
}
