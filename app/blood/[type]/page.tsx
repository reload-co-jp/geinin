import Link from "next/link"
import { notFound } from "next/navigation"
import { AdSplit } from "@/components/ad-split"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { CrossLinks } from "@/components/cross-links"
import { InArticleAd } from "@/components/in-article-ad"
import { Photo } from "@/components/photo"
import { nodeHref } from "@/lib/graph"
import { bloodHref, HREF, total, typeBySlug, types } from "../model"

type Props = { params: Promise<{ type: string }> }

export const generateStaticParams = () => types.map((t) => ({ type: t.slug }))

export const generateMetadata = async ({ params }: Props) => {
  const t = typeBySlug.get((await params).type)
  if (!t) return {}
  return {
    title: `${t.label}の芸人一覧｜血液型が${t.label}のお笑い芸人${t.members.length}人`,
    description: `血液型が${t.label}の吉本興業の芸人${t.members.length}人の一覧。${t.members
      .slice(0, 8)
      .map((m) => m.name)
      .join("・")}ほか。メンバーが${t.label}同士のコンビも掲載`,
    alternates: { canonical: bloodHref(t.slug) },
  }
}

const css = `
.blood { list-style: none; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(10rem, 1fr)); gap: .5rem; }
.blood li { display: flex; gap: .4rem; align-items: center; }
.blood li > span { min-width: 0; overflow-wrap: anywhere; }
.blood small { display: block; color: var(--muted); font-size: .75rem; }
.blood-page h2 { font-size: 1.15rem; margin: 1.5rem 0 .5rem; }
`

const Page = async ({ params }: Props) => {
  const t = typeBySlug.get((await params).type)
  if (!t) notFound()
  return (
    <div className="page blood-page">
      <style>{css}</style>
      <Breadcrumbs
        items={[
          ["トップ", "/"],
          ["血液型別", HREF],
          [t.label, bloodHref(t.slug)],
        ]}
      />
      <h1 className="page-title">
        {t.label}の芸人
        <span style={{ color: "var(--muted)", fontWeight: "normal" }}>
          {" "}
          {t.members.length}人
        </span>
      </h1>
      <p className="lead">
        吉本興業の公式プロフィールで血液型を{t.label}
        としている芸人です。血液型の載っている{total.toLocaleString()}人の
        {t.percent}
        %にあたります。賞レース成績や共演の多い順に並べ、名前の下に所属コンビを添えています。ほかの事務所の芸人は含みません。
      </p>
      <ul className="nd-chips">
        {types
          .filter((x) => x !== t)
          .map((x) => (
            <li key={x.slug}>
              <Link className="chip" href={bloodHref(x.slug)}>
                {x.label}の芸人<small>{x.members.length}人</small>
              </Link>
            </li>
          ))}
      </ul>
      <InArticleAd />
      <AdSplit items={t.members} size={150}>
        {(part) => (
          <ul className="blood">
            {part.map((m) => (
              <li key={m.id}>
                <Photo src={m.photo} size={40} />
                <span>
                  <Link href={nodeHref(m.id)} prefetch={false}>
                    {m.name}
                  </Link>
                  {m.group && <small>{m.group}</small>}
                </span>
              </li>
            ))}
          </ul>
        )}
      </AdSplit>
      {t.groups.length > 0 && (
        <section>
          <h2>{t.label}同士のコンビ・グループ</h2>
          <ul>
            {t.groups.map((g) => (
              <li key={g.id}>
                <Link href={nodeHref(g.id)}>{g.name}</Link>（
                {g.members.map((m) => m.name).join("・")}）
              </li>
            ))}
          </ul>
        </section>
      )}
      <CrossLinks
        name={`${t.label}の芸人`}
        ids={t.members.map((m) => m.id)}
        exclude={["blood"]}
      />
    </div>
  )
}

export default Page
