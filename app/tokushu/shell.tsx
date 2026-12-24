// 節を自由に組む特集記事の外枠（パンくず・構造化データ・見出し・要点・目次）
import Link from "next/link"
import { FC, ReactNode } from "react"
import type { Feature } from "@/app/tokushu/feature"
import { css } from "@/app/tokushu/shared"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { JsonLd } from "@/components/json-ld"
import { TOKUSHU_HREF } from "@/lib/nav"

const SITE = "https://geinin.reload.co.jp"

export const FeatureShell: FC<{
  meta: Pick<Feature, "href" | "title" | "description" | "published">
  label: string
  lead: string
  points: string[]
  toc: [string, string][]
  extraCss?: string
  children: ReactNode
}> = ({ meta, label, lead, points, toc, extraCss = "", children }) => (
  <article className="page sfa">
    <style>{`${css}.sfa section { scroll-margin-top: 7rem; }${extraCss}`}</style>
    <Breadcrumbs
      items={[
        ["トップ", "/"],
        ["特集", TOKUSHU_HREF],
        [label, meta.href],
      ]}
    />
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "Article",
        headline: meta.title,
        description: meta.description,
        datePublished: meta.published,
        mainEntityOfPage: `${SITE}${meta.href}`,
        author: { "@type": "Organization", name: "芸人データベース" },
      }}
    />
    <h1 className="page-title">{meta.title.split("｜")[0]}</h1>
    <p className="lead">{lead}</p>
    <ul>
      {points.map((p) => (
        <li key={p}>{p}</li>
      ))}
    </ul>
    <ul className="nd-chips">
      {toc.map(([id, text]) => (
        <li key={id}>
          <a className="chip" href={`#${id}`}>
            {text}
          </a>
        </li>
      ))}
    </ul>
    {children}
  </article>
)

export const Related: FC<{ links: [string, string][] }> = ({ links }) => (
  <section>
    <h2>関連ページ</h2>
    <ul className="nd-chips">
      {links.map(([href, label]) => (
        <li key={href}>
          <Link className="chip" href={href}>
            {label}
          </Link>
        </li>
      ))}
    </ul>
  </section>
)
