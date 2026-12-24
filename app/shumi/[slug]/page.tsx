import Link from "next/link"
import { notFound } from "next/navigation"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { InArticleAd } from "@/components/in-article-ad"
import { Photo } from "@/components/photo"
import { nodeHref } from "@/lib/graph"
import { HREF, topicBySlug, topicHref, topics } from "../model"

type Props = { params: Promise<{ slug: string }> }

export const generateStaticParams = () => topics.map(({ slug }) => ({ slug }))

export const generateMetadata = async ({ params }: Props) => {
  const t = topicBySlug.get((await params).slug)
  if (!t) return {}
  return {
    title: `${t.label}が趣味・特技の芸人一覧｜吉本の${t.members.length}人`,
    description: `${t.label}を趣味・特技に挙げている吉本興業の芸人${t.members.length}人の一覧。${t.members
      .slice(0, 8)
      .map((m) => m.name)
      .join("・")}ほか。公式プロフィールの表記と所属コンビも掲載`,
    alternates: { canonical: topicHref(t.slug) },
  }
}

const css = `
.shumi { list-style: none; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr)); gap: .7rem 1rem; }
.shumi li { display: flex; gap: .5rem; align-items: center; }
.shumi li > span { min-width: 0; overflow-wrap: anywhere; }
.shumi small { display: block; color: var(--muted); font-size: .75rem; line-height: 1.5; }
.shumi-page h2 { font-size: 1.15rem; margin: 1.5rem 0 .5rem; }
.shumi-page section { scroll-margin-top: 7rem; }
`

const MAX_WORDS = 60
const short = (s: string) =>
  s.length > MAX_WORDS ? `${s.slice(0, MAX_WORDS)}…` : s

const Page = async ({ params }: Props) => {
  const t = topicBySlug.get((await params).slug)
  if (!t) notFound()
  return (
    <div className="page shumi-page">
      <style>{css}</style>
      <Breadcrumbs
        items={[
          ["トップ", "/"],
          ["趣味・特技別", HREF],
          [t.label, topicHref(t.slug)],
        ]}
      />
      <h1 className="page-title">
        {t.label}が趣味・特技の芸人
        <span style={{ color: "var(--muted)", fontWeight: "normal" }}>
          {" "}
          {t.members.length}人
        </span>
      </h1>
      <p className="lead">
        吉本興業の公式プロフィールの趣味・特技欄で{t.label}
        を挙げている芸人です。賞レース成績や共演の多い順に並べ、名前の下に公式プロフィールの表記を添えています。両方に挙げている人は特技に入れています。ほかの事務所の芸人は含みません。
      </p>
      <ul className="nd-chips">
        {t.sections.map((s) => (
          <li key={s.key}>
            <a className="chip" href={`#${s.key}`}>
              {s.title}
              <small>{s.members.length}人</small>
            </a>
          </li>
        ))}
        {t.groups.length > 0 && (
          <li>
            <a className="chip" href="#groups">
              趣味・特技が同じコンビ
            </a>
          </li>
        )}
      </ul>
      {t.sections.map((s, i) => (
        <section key={s.key} id={s.key}>
          {i === 1 && <InArticleAd />}
          <h2>{s.title}</h2>
          <ul className="shumi">
            {s.members.map((m) => (
              <li key={m.id}>
                <Photo src={m.photo} size={44} />
                <span>
                  <Link href={nodeHref(m.id)}>{m.name}</Link>
                  {m.group && `（${m.group}）`}
                  <small>{short(m.words.join("、"))}</small>
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {t.groups.length > 0 && (
        <section id="groups">
          <h2>{t.label}が共通の趣味・特技のコンビ・グループ</h2>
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
      <section>
        <h2>ほかの趣味・特技</h2>
        <ul className="nd-chips">
          {topics
            .filter((x) => x !== t)
            .map((x) => (
              <li key={x.slug}>
                <Link className="chip" href={topicHref(x.slug)}>
                  {x.label}
                </Link>
              </li>
            ))}
        </ul>
      </section>
    </div>
  )
}

export default Page
