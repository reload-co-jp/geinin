import Link from "next/link"
import { notFound } from "next/navigation"
import { FC, ReactNode } from "react"
import { entityHref, type RankRow } from "@/app/ranking/shared"
import { css as rankCss, RankTable } from "@/app/ranking/table"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { InArticleAd } from "@/components/in-article-ad"
import { JsonLd } from "@/components/json-ld"
import {
  articleBySlug,
  articles,
  articleTitle,
  top,
  type Article,
} from "./model"

type Props = { params: Promise<{ slug: string }> }

const SITE = "https://geinin.reload.co.jp"
const PUBLISHED = "2026-12-23"
const SHOWN = 10

export const dynamicParams = false
export const generateStaticParams = () => articles.map(({ slug }) => ({ slug }))

// 1位の名前。同じ値が並べば全組、多すぎるときは3組まで
const leaders = (rows: RankRow[]) => {
  const xs = rows.filter((r) => r.rank === 1).map((r) => r.name)
  return xs.length > 3
    ? `${xs.slice(0, 3).join("・")}など${xs.length}組`
    : xs.join("・")
}

const descriptionOf = (a: Article) =>
  `${a.competition}の準決勝に進んだ全${a.total}組を${a.from}〜${a.to}年の${a.held.length}大会分集計。最多進出は${leaders(a.counts)}の${a.counts[0].value}回、連続進出の最長は${leaders(a.streaks)}の${a.streaks[0].value}大会、決勝未進出での最多は${leaders(a.noFinal)}の${a.noFinal[0].value}回。歴代王者が何回目の準決勝で優勝したかもまとめています。`

export const generateMetadata = async ({ params }: Props) => {
  const a = articleBySlug.get((await params).slug)
  if (!a) return {}
  const title = articleTitle(a)
  const description = descriptionOf(a)
  return {
    title,
    description,
    alternates: { canonical: a.href },
    openGraph: {
      title,
      description,
      type: "article",
      url: a.href,
      publishedTime: PUBLISHED,
    },
    twitter: { title, description },
  }
}

const css = `
${rankCss}
.sfa h2 { font-size: 1.15rem; margin: 2rem 0 .5rem; }
.sfa-scroll { overflow-x: auto; }
.sfa-years { width: 100%; border-collapse: collapse; font-size: .9rem; }
.sfa-years th, .sfa-years td { padding: .4rem .35rem; border-bottom: 1px solid var(--line); text-align: right; white-space: nowrap; }
.sfa-years th:last-child, .sfa-years td:last-child { text-align: left; white-space: normal; min-width: 9rem; }
.sfa-years small { color: var(--muted); display: inline-block; }
`

const Name: FC<{ id: string; name: string }> = ({ id, name }) => {
  const href = entityHref({ id })
  return href ? <Link href={href}>{name}</Link> : <>{name}</>
}

const Section: FC<{
  id: string
  title: string
  rows?: RankRow[]
  unit?: string
  children: ReactNode
}> = ({ id, title, rows, unit = "回", children }) => (
  <section id={id}>
    <h2>{title}</h2>
    {children}
    {rows && (
      <RankTable
        ranking={{ rows, unit, href: entityHref }}
        limit={rows.length}
      />
    )}
  </section>
)

const Page = async ({ params }: Props) => {
  const a = articleBySlug.get((await params).slug)
  if (!a) notFound()
  const title = articleTitle(a)
  const champs = a.years.flatMap((y) =>
    y.champion ? [{ ...y.champion, year: y.year }] : []
  )
  const slowest = champs.toSorted((x, y) => y.nth - x.nth)[0]
  const firstTry = champs.filter((c) => c.nth === 1)
  const late = a.firstFinals[0]
  const straight = a.firstFinals.filter((r) => r.value === 1).length
  const other = articles.filter((x) => x.slug !== a.slug)
  const sections = [
    ["count", "最多進出"],
    ["streak", "連続進出"],
    ["no-final", "決勝未進出の常連"],
    ["first-final", "初の決勝まで"],
    ["champions", "歴代王者と年ごとの記録"],
  ]

  return (
    <article className="page sfa">
      <style>{css}</style>
      <Breadcrumbs
        items={[
          ["トップ", "/"],
          ["賞レース", "/races/"],
          [a.competition, `/races/${a.race}/`],
          ["準決勝の記録", a.href],
        ]}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: title,
          description: descriptionOf(a),
          datePublished: PUBLISHED,
          mainEntityOfPage: `${SITE}${a.href}`,
          author: { "@type": "Organization", name: "芸人データベース" },
        }}
      />
      <h1 className="page-title">{a.short}準決勝の記録まとめ</h1>
      <p className="lead">
        {a.competition}の準決勝に進んだのは、{a.from}〜{a.to}年の
        {a.held.length}大会でのべ
        {a.years.reduce((n, y) => n + y.semi, 0)}組、重複を除くと{a.total}
        組です。このうち{a.once}
        組は1回だけの進出でした。何度も勝ち上がった組、あと一歩で決勝に届かなかった組、王者が優勝するまでの道のりを記録で振り返ります。
      </p>
      <ul>
        <li>
          最多進出は<b>{leaders(a.counts)}</b>の{a.counts[0].value}回
        </li>
        <li>
          連続進出の最長は<b>{leaders(a.streaks)}</b>の{a.streaks[0].value}
          大会連続
        </li>
        <li>
          決勝に進んだことのない組の最多は<b>{leaders(a.noFinal)}</b>の
          {a.noFinal[0].value}回
        </li>
        <li>
          優勝までに最も多く準決勝を戦った王者は<b>{slowest.name}</b>（
          {slowest.year}年、{slowest.nth}回目の準決勝）
        </li>
      </ul>
      <ul className="nd-chips">
        {sections.map(([id, label]) => (
          <li key={id}>
            <a className="chip" href={`#${id}`}>
              {label}
            </a>
          </li>
        ))}
      </ul>

      <Section
        id="count"
        title={`${a.short}準決勝の最多進出は${leaders(a.counts)}`}
        rows={top(a.counts, SHOWN)}
      >
        <p>準決勝に進んだ回数の上位です。決勝に進んだ年も含みます。</p>
      </Section>
      <p>
        <Link href={`/ranking/semifinals-${a.race}/`}>
          準決勝進出回数ランキングの続きを見る →
        </Link>
      </p>

      <InArticleAd />

      <Section
        id="streak"
        title={`連続進出の最長は${a.streaks[0].value}大会`}
        rows={top(a.streaks, SHOWN)}
        unit="大会"
      >
        <p>
          続けて準決勝に進んだ大会の数です。
          {a.race === "m1" &&
            "M-1が開催されなかった2011〜2014年は数えず、2010年と2015年は続いた大会として扱います。"}
        </p>
      </Section>

      <Section
        id="no-final"
        title="決勝にあと一歩、準決勝の常連"
        rows={top(a.noFinal, SHOWN)}
      >
        <p>
          {a.competition}
          の決勝に一度も進んでいない組を、準決勝進出の多い順に並べました。解散した組や、現在は出場していない組も含みます。
        </p>
      </Section>

      <Section
        id="first-final"
        title={`初の決勝まで準決勝${late.value}回、${leaders(a.firstFinals)}`}
        rows={top(a.firstFinals, SHOWN)}
        unit="回目"
      >
        <p>
          初めて決勝に進んだのが何回目の準決勝だったかを数えました。決勝を経験した
          {a.firstFinals.length}組のうち、{straight}
          組は初めての準決勝でそのまま決勝に進んでいます。
        </p>
      </Section>

      <Section id="champions" title="歴代王者は何回目の準決勝で優勝したか">
        <p>
          {firstTry.length > 0 && (
            <>
              初めての準決勝で優勝まで駆け上がったのは
              {firstTry
                .toReversed()
                .map((c) => `${c.name}（${c.year}年）`)
                .join("、")}
              の{firstTry.length}組です。
            </>
          )}
          「初進出」は、その年に初めて準決勝へ進んだ組の数です。
        </p>
        <div className="sfa-scroll">
          <table className="sfa-years">
            <thead>
              <tr>
                <th scope="col">年</th>
                <th scope="col">準決勝</th>
                <th scope="col">初進出</th>
                <th scope="col">決勝</th>
                <th scope="col">優勝</th>
              </tr>
            </thead>
            <tbody>
              {a.years.map((y) => (
                <tr key={y.year}>
                  <td>
                    <Link href={`/races/${a.race}/${y.year}/`}>{y.year}</Link>
                  </td>
                  <td>{y.semi}組</td>
                  <td>{y.debut === null ? "–" : `${y.debut}組`}</td>
                  <td>{y.final}組</td>
                  <td>
                    {y.champion && (
                      <>
                        <Name {...y.champion} />{" "}
                        <small>準決勝{y.champion.nth}回目</small>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <section>
        <h2>集計の方法と出典</h2>
        <ul className="pf-small">
          <li>
            出場名義ごとに数えています。メンバーが以前組んでいたコンビの記録は合算しません。
          </li>
          <li>
            名前は現在のコンビ名で載せています。リンクのない名前は、当サイトに個別ページがない組です。
          </li>
          <li>
            準決勝を欠場・辞退した組と繰り上げで出場した組の扱いは、出典の進出者一覧に従います。
          </li>
          <li>
            出典:{" "}
            {a.race === "m1" ? (
              <>
                2015年以降は
                <a href="https://www.m-1gp.com/" rel="noopener noreferrer">
                  M-1グランプリ公式サイト
                </a>
                、2010年以前は
                <a
                  href="https://natalie.mu/owarai/award/m-1gp"
                  rel="noopener noreferrer"
                >
                  お笑いナタリー
                </a>
                の大会ページ
              </>
            ) : (
              <>
                <a
                  href="https://natalie.mu/owarai/award/king-of-conte"
                  rel="noopener noreferrer"
                >
                  お笑いナタリー
                </a>
                の大会ページ。名簿が公開されている年は
                <a
                  href="https://www.king-of-conte.com/"
                  rel="noopener noreferrer"
                >
                  キングオブコント公式サイト
                </a>
                とも照合
              </>
            )}
          </li>
        </ul>
      </section>

      <section>
        <h2>関連ページ</h2>
        <ul className="nd-chips">
          {other.map((x) => (
            <li key={x.slug}>
              <Link className="chip" href={x.href}>
                {x.short}準決勝の記録まとめ
              </Link>
            </li>
          ))}
          <li>
            <Link className="chip" href={`/races/${a.race}/`}>
              {a.competition} 歴代決勝
            </Link>
          </li>
          <li>
            <Link className="chip" href="/ranking/semifinals/">
              3大会合計の準決勝進出回数
            </Link>
          </li>
        </ul>
      </section>
    </article>
  )
}

export default Page
