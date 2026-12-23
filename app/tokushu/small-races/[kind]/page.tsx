import Link from "next/link"
import { notFound } from "next/navigation"
import { css, Section } from "@/app/tokushu/shared"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { InArticleAd } from "@/components/in-article-ad"
import { JsonLd } from "@/components/json-ld"
import { smallRaceDetails } from "@/data/small-race-details"
import { byKind, HREF, kindHref, RESULTS_HREF } from "../model"
import { Winners } from "../parts"

type Props = { params: Promise<{ kind: string }> }
type Genre = (typeof byKind)[number]

const SITE = "https://geinin.reload.co.jp"
const PUBLISHED = "2026-12-23"
const RECENT = 3

export const dynamicParams = false
export const generateStaticParams = () => byKind.map(({ kind }) => ({ kind }))

const find = async ({ params }: Props) => {
  const { kind } = await params
  return byKind.find((k) => k.kind === kind)
}

const titleOf = (k: Genre) => `${k.articleTitle}${k.races.length}選`
const descriptionOf = (k: Genre) =>
  `${k.races
    .slice(0, 4)
    .map((r) => r.name)
    .join(
      "、"
    )}など${k.races.length}大会の成り立ち、ルール、見どころ、最近の優勝者を紹介します。`

export const generateMetadata = async (props: Props) => {
  const k = await find(props)
  if (!k) return {}
  const title = titleOf(k)
  const description = descriptionOf(k)
  const url = kindHref(k.kind)
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      type: "article",
      url,
      publishedTime: PUBLISHED,
    },
    twitter: { title, description },
  }
}

const genreCss = `
.sg h3 { font-size: .95rem; margin: 1rem 0 .15rem; }
.sg section p { margin: .25rem 0; }
.sg section[id] { scroll-margin-top: 4rem; }
.sg table { width: 100%; border-collapse: collapse; font-size: .9rem; }
.sg th, .sg td { padding: .4rem .35rem; border-bottom: 1px solid var(--line); text-align: left; min-width: 7rem; }
.sg-wins { padding-left: 1.25rem; margin: .25rem 0; }
`

const Page = async (props: Props) => {
  const k = await find(props)
  if (!k) notFound()
  const title = titleOf(k)
  const url = kindHref(k.kind)
  return (
    <article className="page sfa sg">
      <style>{css + genreCss}</style>
      <Breadcrumbs
        items={[
          ["トップ", "/"],
          ["賞レース", "/races/"],
          ["小さな賞レース特集", HREF],
          [k.title, url],
        ]}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: title,
          description: descriptionOf(k),
          datePublished: PUBLISHED,
          mainEntityOfPage: `${SITE}${url}`,
          author: { "@type": "Organization", name: "芸人データベース" },
        }}
      />
      <h1 className="page-title">{title}</h1>
      <p className="lead">{k.intro}</p>

      <Section id="list" title="大会の早見表">
        <div className="sfa-scroll">
          <table>
            <thead>
              <tr>
                <th>大会</th>
                <th>競うもの</th>
                <th>優勝賞金</th>
              </tr>
            </thead>
            <tbody>
              {k.races.map((r) => (
                <tr key={r.id}>
                  <td>
                    <a href={`#${r.id}`}>{r.name}</a>
                  </td>
                  <td>{smallRaceDetails[r.id].axis}</td>
                  <td>{smallRaceDetails[r.id].prize ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="pf-small">
          「—」は、賞金の有無や金額を確認できていない大会です。
        </p>
      </Section>

      {k.races.map((r, i) => {
        const d = smallRaceDetails[r.id]
        return (
          <div key={r.id}>
            {i > 0 && i % 3 === 0 && <InArticleAd />}
            <Section id={r.id} title={r.name}>
              <p className="pf-small">
                {r.host}／{r.status}
              </p>
              <p>{r.about}</p>
              <h3>成り立ち</h3>
              <p>{d.origin}</p>
              <h3>ルールと審査</h3>
              <p>{d.rules}</p>
              <h3>見どころ</h3>
              <p>{d.points}</p>
              <h3>{r.editions.length > RECENT ? "最近の優勝者" : "優勝者"}</h3>
              <ul className="sg-wins">
                {r.editions
                  .slice(-RECENT)
                  .toReversed()
                  .map((e) => (
                    <li key={e.label}>
                      {e.label}: <Winners edition={e} />
                    </li>
                  ))}
              </ul>
              <p className="pf-small">
                <Link href={`${RESULTS_HREF}#${r.id}`}>{r.name}の全結果 →</Link>
              </p>
              <p className="pf-small">
                出典:{" "}
                {r.sources.map(([label, href], j) => (
                  <span key={href}>
                    {j > 0 && "、"}
                    <a href={href} rel="noopener noreferrer">
                      {label}
                    </a>
                  </span>
                ))}
              </p>
            </Section>
          </div>
        )
      })}

      <InArticleAd />

      <Section id="summary" title="このジャンルの特徴">
        <p>{k.outro}</p>
      </Section>

      <section>
        <h2>ほかのジャンルの記事</h2>
        <ul className="nd-chips">
          {[
            ...byKind
              .filter((x) => x.kind !== k.kind)
              .map((x) => [kindHref(x.kind), x.title]),
            [HREF, "小さな賞レース特集"],
            [RESULTS_HREF, "結果まとめ"],
          ].map(([href, label]) => (
            <li key={href}>
              <Link className="chip" href={href}>
                {label}
              </Link>
            </li>
          ))}
        </ul>
        <p className="pf-small">2026年12月23日時点で確認した内容です。</p>
      </section>
    </article>
  )
}

export default Page
