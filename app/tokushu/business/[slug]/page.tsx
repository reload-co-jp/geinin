import Link from "next/link"
import { notFound } from "next/navigation"
import { featureMetadata, resolve } from "@/app/tokushu/feature"
import { listCss, SITE, Sources, Who } from "@/app/tokushu/feature-page"
import { css, Section } from "@/app/tokushu/shared"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { InArticleAd } from "@/components/in-article-ad"
import { JsonLd } from "@/components/json-ld"
import { feature } from "../data"
import { shopBySlug, shopHref, shops, type Shop } from "../shops"

type Props = { params: Promise<{ slug: string }> }

const PUBLISHED = "2026-12-27"

const infoCss = `
.shop-info { display: grid; grid-template-columns: max-content minmax(0, 1fr); margin: .75rem 0; }
.shop-info > div { display: grid; grid-template-columns: subgrid; grid-column: 1 / -1; gap: 1rem; padding: .6rem .25rem; border-bottom: 1px solid var(--line); }
.shop-info dt { max-width: 9rem; color: var(--muted); font-size: .85rem; }
.shop-info dd { margin: 0; overflow-wrap: anywhere; }
`

export const dynamicParams = false
export const generateStaticParams = () => shops.map(({ slug }) => ({ slug }))

const ownersOf = (s: Shop) => s.who.map((w) => resolve(w).name).join("・")

const titleOf = (s: Shop) =>
  `${s.name}｜${ownersOf(s)}の飲食店${s.closed ? "（閉店）" : ""}の詳細・経緯`

export const generateMetadata = async ({ params }: Props) => {
  const s = shopBySlug.get((await params).slug)
  if (!s) return {}
  return featureMetadata({
    href: shopHref(s),
    title: titleOf(s),
    description: s.summary,
    published: PUBLISHED,
  })
}

const Page = async ({ params }: Props) => {
  const s = shopBySlug.get((await params).slug)
  if (!s) notFound()
  const href = shopHref(s)
  return (
    <article className="page sfa">
      <style>{css + listCss + infoCss}</style>
      <Breadcrumbs
        items={[
          ["トップ", "/"],
          [feature.label, feature.href],
          [s.name, href],
        ]}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: titleOf(s),
          description: s.summary,
          datePublished: PUBLISHED,
          mainEntityOfPage: `${SITE}${href}`,
          author: { "@type": "Organization", name: "芸人データベース" },
        }}
      />
      <h1 className="page-title">{s.name}</h1>
      <p className="pf-small">{s.meta}</p>
      <p className="lead">{s.summary}</p>
      <Section id="info" title="基本情報">
        <dl className="shop-info">
          <div>
            <dt>芸人</dt>
            <dd>
              <Who who={s.who} />
            </dd>
          </div>
          {s.info.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </Section>
      {s.story.map(([heading, paragraphs]) => (
        <section key={heading}>
          <h2>{heading}</h2>
          {paragraphs.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </section>
      ))}
      <InArticleAd />
      <Section id="timeline" title="年表">
        <ul className="ft">
          {s.timeline.map(([when, what]) => (
            <li key={when + what}>
              <small>{when}</small>
              {what}
            </li>
          ))}
        </ul>
      </Section>
      <section>
        <h2>出典</h2>
        <p className="pf-small">
          <Sources sources={s.sources} />
        </p>
        <p className="pf-small">
          2026年12月27日時点で確認できた内容です。
          {!s.closed &&
            "営業時間や店舗は変わることがあるため、訪れる前に公式の情報を確かめてください。"}
        </p>
      </section>
      <section>
        <h2>ほかの芸人の飲食店</h2>
        <ul className="nd-chips">
          {[
            ...shops
              .filter((x) => x !== s && !x.closed)
              .map((x) => [shopHref(x), x.name]),
            [feature.href, "芸人の飲食店・ブランド一覧"],
          ].map(([to, label]) => (
            <li key={to}>
              <Link className="chip" href={to}>
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </article>
  )
}

export default Page
