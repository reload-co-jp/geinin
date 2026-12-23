// 曲・映画・ドラマの特集記事で共用する見た目
import Link from "next/link"
import { FC, Fragment, ReactNode } from "react"
import { entityHref } from "@/app/ranking/shared"
import { css, Section } from "@/app/tokushu/shared"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { InArticleAd } from "@/components/in-article-ad"
import { JsonLd } from "@/components/json-ld"
import type { Work } from "./data"
import {
  blocksOf,
  dateLabel,
  hrefOf,
  KINDS,
  nameOf,
  titles,
  wikiUrl,
  type Kind,
} from "./model"

const SITE = "https://geinin.reload.co.jp"
const PUBLISHED = "2026-12-24"
const SHORT: Record<Kind, string> = {
  songs: "芸人が出した曲",
  movies: "芸人が出演した映画",
  dramas: "芸人が出演したドラマ",
}

const listCss = `
.wk { list-style: none; padding: 0; margin: .75rem 0; display: grid; }
.wk li { padding: .6rem .25rem; border-bottom: 1px solid var(--line); overflow-wrap: anywhere; }
.wk small { display: block; color: var(--muted); font-size: .8rem; }
`

export const worksMetadata = (kind: Kind, description: string) => ({
  title: titles[kind],
  description,
  alternates: { canonical: hrefOf(kind) },
  openGraph: {
    title: titles[kind],
    description,
    type: "article",
    url: hrefOf(kind),
    publishedTime: PUBLISHED,
  },
  twitter: { title: titles[kind], description },
})

export const Names: FC<{ by: string[] }> = ({ by }) =>
  by.map(nameOf).map(({ id, name }, i) => (
    <Fragment key={name}>
      {i > 0 && "・"}
      {id ? <Link href={entityHref({ id })!}>{name}</Link> : name}
    </Fragment>
  ))

const Row: FC<{ work: Work }> = ({ work: w }) => (
  <li>
    <b>{w.title}</b>
    <small>
      {dateLabel(w.date)} / {w.credit}
    </small>
    <div>
      <Names by={w.by} />
      {w.role && `：${w.role}`}
    </div>
    <div className="pf-small">{w.note}</div>
    {w.award && <div className="pf-small">★ {w.award}</div>}
    <small>
      出典:{" "}
      <a href={wikiUrl(w.wiki)} target="_blank" rel="noreferrer">
        Wikipedia「{w.wiki}」
      </a>
      {w.source && (
        <>
          、
          <a href={w.source[1]} target="_blank" rel="noreferrer">
            {w.source[0]}
          </a>
        </>
      )}
    </small>
  </li>
)

export const WorksArticle: FC<{
  kind: Kind
  description: string
  lead: ReactNode
  points: ReactNode[]
  // 作品の一覧の前に置く、記事ごとの節
  extra?: { id: string; title: string; body: ReactNode }
  notes: string[]
}> = ({ kind, description, lead, points, extra, notes }) => {
  const blocks = blocksOf[kind]
  return (
    <article className="page sfa">
      <style>{css + listCss}</style>
      <Breadcrumbs
        items={[
          ["トップ", "/"],
          [SHORT[kind], hrefOf(kind)],
        ]}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: titles[kind],
          description,
          datePublished: PUBLISHED,
          mainEntityOfPage: `${SITE}${hrefOf(kind)}`,
          author: { "@type": "Organization", name: "芸人データベース" },
        }}
      />
      <h1 className="page-title">{titles[kind].split("｜")[0]}</h1>
      <p className="lead">{lead}</p>
      <ul>
        {points.map((p, i) => (
          <li key={i}>{p}</li>
        ))}
      </ul>
      <ul className="nd-chips">
        {[...(extra ? [extra] : []), ...blocks].map((b) => (
          <li key={b.id}>
            <a className="chip" href={`#${b.id}`}>
              {b.title}
            </a>
          </li>
        ))}
      </ul>

      {extra && (
        <Section id={extra.id} title={extra.title}>
          {extra.body}
        </Section>
      )}
      {blocks.map((b, i) => (
        <Fragment key={b.id}>
          <Section id={b.id} title={b.title}>
            <p>{b.lead}</p>
            <ul className="wk">
              {b.works.map((w) => (
                <Row key={w.title} work={w} />
              ))}
            </ul>
          </Section>
          {i < 2 && <InArticleAd />}
        </Fragment>
      ))}

      <section>
        <h2>掲載の基準と出典</h2>
        <ul className="pf-small">
          {notes.map((n) => (
            <li key={n}>{n}</li>
          ))}
          <li>
            代表的な作品を選んで紹介しており、すべての作品の一覧ではありません。名前にリンクのない人は、当サイトに登録がありません。
          </li>
        </ul>
      </section>

      <section>
        <h2>関連ページ</h2>
        <ul className="nd-chips">
          {[
            ...KINDS.filter((k) => k !== kind).map((k) => [
              hrefOf(k),
              SHORT[k],
            ]),
            ["/programs/", "番組一覧"],
            ["/races/", "賞レース一覧"],
          ].map(([href, label]) => (
            <li key={href}>
              <Link className="chip" href={href}>
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </article>
  )
}
