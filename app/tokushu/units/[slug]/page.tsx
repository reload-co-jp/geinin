import Link from "next/link"
import { notFound } from "next/navigation"
import { featureMetadata } from "@/app/tokushu/feature"
import { listCss, SITE, Sources, Who } from "@/app/tokushu/feature-page"
import { css, Section } from "@/app/tokushu/shared"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { InArticleAd } from "@/components/in-article-ad"
import { JsonLd } from "@/components/json-ld"
import { feature } from "../data"
import { unitBySlug, unitHref, units, type Unit } from "../list"

type Props = { params: Promise<{ slug: string }> }

export const dynamicParams = false
export const generateStaticParams = () => units.map(({ slug }) => ({ slug }))

const titleOf = (u: Unit) => `${u.name}とは｜メンバー・年表・作品まとめ`

export const generateMetadata = async ({ params }: Props) => {
  const u = unitBySlug.get((await params).slug)
  if (!u) return {}
  return featureMetadata({
    href: unitHref(u),
    title: titleOf(u),
    description: `${u.summary}${u.name}のメンバー、結成の経緯、年表をまとめました。`,
    published: feature.published,
  })
}

const Page = async ({ params }: Props) => {
  const u = unitBySlug.get((await params).slug)
  if (!u) notFound()
  const href = unitHref(u)
  const same = units.filter((x) => x.kind === u.kind && x !== u)
  return (
    <article className="page sfa">
      <style>{css + listCss}</style>
      <Breadcrumbs
        items={[
          ["トップ", "/"],
          [feature.label, feature.href],
          [u.name, href],
        ]}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: titleOf(u),
          description: u.summary,
          datePublished: feature.published,
          mainEntityOfPage: `${SITE}${href}`,
          author: { "@type": "Organization", name: "芸人データベース" },
        }}
      />
      <h1 className="page-title">{u.name}</h1>
      <p className="pf-small">{u.meta}</p>
      <p className="lead">{u.summary}</p>
      <Section id="members" title="メンバー">
        <ul>
          {u.members.map(([m, note]) => (
            <li key={m}>
              <Who who={[m]} />
              {note && <span className="pf-small">（{note}）</span>}
            </li>
          ))}
        </ul>
        {u.memberNote && <p className="pf-small">{u.memberNote}</p>}
      </Section>
      {u.story.map(([heading, paragraphs]) => (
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
          {u.timeline.map(([when, what]) => (
            <li key={when + what}>
              <small>{when}</small>
              {what}
            </li>
          ))}
        </ul>
      </Section>
      <Section id="works" title={u.worksTitle ?? "主な作品"}>
        <ul className="ft">
          {u.works.map(([name, note]) => (
            <li key={name}>
              {name}
              <small>{note}</small>
            </li>
          ))}
        </ul>
      </Section>
      <section>
        <h2>出典</h2>
        <p className="pf-small">
          <Sources sources={u.sources} />
        </p>
        <p className="pf-small">
          2026年12月23日時点で確認できた内容です。登録のある人は、現在登録している芸名で載せています。
        </p>
      </section>
      <section>
        <h2>ほかのユニット</h2>
        <ul className="nd-chips">
          {[
            ...same.map((x) => [unitHref(x), x.name]),
            [feature.href, "芸人のユニット一覧"],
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
