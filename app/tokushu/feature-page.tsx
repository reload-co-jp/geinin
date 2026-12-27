import Link from "next/link"
import { FC, Fragment } from "react"
import { entityHref } from "@/app/ranking/shared"
import { css, Section } from "@/app/tokushu/shared"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { InArticleAd } from "@/components/in-article-ad"
import { JsonLd } from "@/components/json-ld"
import { Photo } from "@/components/photo"
import { graph } from "@/lib/db"
import { resolve, type Entry, type Feature } from "./feature"

export const SITE = "https://geinin.reload.co.jp"

export const listCss = `
.ft { list-style: none; padding: 0; margin: .75rem 0; display: grid; }
.ft li { padding: .75rem .25rem; border-bottom: 1px solid var(--line); overflow-wrap: anywhere; display: flow-root; }
.ft-photo { float: right; margin-left: .75rem; }
.ft h3 { font-size: 1rem; margin: 0; }
.ft p { margin: .3rem 0; }
.ft small { display: block; color: var(--muted); font-size: .8rem; }
`

export const Who: FC<{ who: string[] }> = ({ who }) =>
  who.map((w, i) => {
    const { id, name } = resolve(w)
    return (
      <Fragment key={w}>
        {i > 0 && "、"}
        {id ? <Link href={entityHref({ id })!}>{name}</Link> : name}
      </Fragment>
    )
  })

export const Sources: FC<{ sources: [string, string][] }> = ({ sources }) =>
  sources.map(([name, url], i) => (
    <Fragment key={url}>
      {i > 0 && "、"}
      <a href={url} target="_blank" rel="noreferrer">
        {name}
      </a>
    </Fragment>
  ))

// 項目が芸人・組そのものなら、同じ名前を2度出さずに見出しをリンクにする
const isSelf = (e: Entry) =>
  !e.href && e.who.length === 1 && resolve(e.who[0]).name === e.name

const photoOf = (e: Entry) =>
  e.who.flatMap((w) => graph.nodes.get(w)?.photo || [])[0]

const Item: FC<{ entry: Entry; photo?: boolean }> = ({ entry: e, photo }) => (
  <li>
    {photo && photoOf(e) && (
      <span className="ft-photo">
        <Photo src={photoOf(e)} size={72} />
      </span>
    )}
    <h3>
      {e.href ? (
        <Link href={e.href}>{e.name}</Link>
      ) : isSelf(e) ? (
        <Who who={e.who} />
      ) : (
        e.name
      )}
    </h3>
    {!isSelf(e) && (
      <div className="pf-small">
        <Who who={e.who} />
      </div>
    )}
    <small>{e.meta}</small>
    <p className="pf-small">{e.body}</p>
    {e.href && (
      <p className="pf-small">
        <Link href={e.href}>
          {e.more ? `${e.name}：${e.more}` : `${e.name}の年表と作品を見る`}
        </Link>
      </p>
    )}
    <small>
      出典: <Sources sources={e.sources} />
    </small>
  </li>
)

// photos: 項目ごとに顔写真を添える。不利益な情報を扱う記事では使わない
export const FeaturePage: FC<{ feature: Feature; photos?: boolean }> = ({
  feature: f,
  photos,
}) => (
  <article className="page sfa">
    <style>{css + listCss}</style>
    <Breadcrumbs
      items={[
        ["トップ", "/"],
        [f.label, f.href],
      ]}
    />
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "Article",
        headline: f.title,
        description: f.description,
        datePublished: f.published,
        mainEntityOfPage: `${SITE}${f.href}`,
        author: { "@type": "Organization", name: "芸人データベース" },
      }}
    />
    <h1 className="page-title">{f.title.split("｜")[0]}</h1>
    <p className="lead">{f.lead}</p>
    <ul>
      {f.points.map((p) => (
        <li key={p}>{p}</li>
      ))}
    </ul>
    <ul className="nd-chips">
      {f.sections.map((s) => (
        <li key={s.id}>
          <a className="chip" href={`#${s.id}`}>
            {s.title}
          </a>
        </li>
      ))}
    </ul>
    {f.sections.map((s, i) => (
      <Fragment key={s.id}>
        {i === 1 && <InArticleAd />}
        <Section id={s.id} title={s.title}>
          {s.lead && <p>{s.lead}</p>}
          <ul className="ft">
            {s.entries.map((e) => (
              <Item key={e.name} entry={e} photo={photos} />
            ))}
          </ul>
        </Section>
      </Fragment>
    ))}
    <section>
      <h2>掲載の基準</h2>
      <ul className="pf-small">
        {f.notes.map((n) => (
          <li key={n}>{n}</li>
        ))}
      </ul>
    </section>
    <section>
      <h2>関連ページ</h2>
      <ul className="nd-chips">
        {f.related.map(([href, label]) => (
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
