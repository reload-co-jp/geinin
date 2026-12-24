import Link from "next/link"
import { FC } from "react"
import { css } from "@/app/tokushu/shared"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { InArticleAd } from "@/components/in-article-ad"
import { JsonLd } from "@/components/json-ld"
import { m1Prelims } from "@/lib/db"
import { nodeHref } from "@/lib/graph"
import {
  absent,
  after,
  finished,
  formedFor,
  HREF,
  LAST,
  next,
  NEXT,
  semifinalists,
  TITLE,
  type Act,
} from "./model"

const SITE = "https://geinin.reload.co.jp"
const PUBLISHED = "2026-12-24"
const HEADING = TITLE.split("｜")[0]
const names = (as: Act[]) => as.map((a) => a.name).join("・")

const finalists = next.filter((a) => a.finals.length)
const semis = next.filter((a) => a.best.stage === "準決勝")
const DESCRIPTION = `M-1グランプリ${NEXT}がラストイヤーになる見込みの${formedFor(NEXT)}年結成のコンビ一覧。${names(finalists)}など、${LAST}年に出場した${next.length}組の最高成績と${LAST}年の結果を掲載。${LAST}年でラストイヤーを終えた組、準決勝進出組のラストイヤー早見表も。`

export const metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: HREF },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    type: "article",
    url: HREF,
    publishedTime: PUBLISHED,
  },
  twitter: { title: TITLE, description: DESCRIPTION },
}

const localCss = `
.sfa section { scroll-margin-top: 7rem; }
.ly { width: 100%; border-collapse: collapse; font-size: .9rem; margin-top: .75rem; }
.ly th, .ly td { padding: .5rem .35rem; border-bottom: 1px solid var(--line); text-align: left; }
.ly thead th { white-space: nowrap; font-size: .8rem; color: var(--muted); }
.ly tbody th { overflow-wrap: anywhere; }
`

type Column = "best" | "latest" | "lastEntry" | "formed" | "lastYear"
const COLUMNS: Record<Column, [string, (a: Act) => string]> = {
  best: ["最高成績", (a) => a.bestLabel],
  latest: [`${LAST}年`, (a) => a.latest ?? "不出場"],
  lastEntry: ["最後の出場", (a) => `${a.lastEntry}年`],
  formed: ["結成", (a) => `${a.formed}年`],
  lastYear: ["ラストイヤー", (a) => `${a.lastYear}年`],
}
const Acts: FC<{ acts: Act[]; columns: Column[] }> = ({ acts, columns }) => (
  <div className="sfa-scroll">
    <table className="ly">
      <thead>
        <tr>
          <th scope="col">コンビ</th>
          {columns.map((c) => (
            <th key={c} scope="col">
              {COLUMNS[c][0]}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {acts.map((a) => (
          <tr key={a.id}>
            <th scope="row">
              <Link href={nodeHref(a.id)}>{a.name}</Link>
            </th>
            {columns.map((c) => (
              <td key={c}>{COLUMNS[c][1](a)}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
)

const Page = () => (
  <article className="page sfa">
    <style>{css + localCss}</style>
    <Breadcrumbs
      items={[
        ["トップ", "/"],
        ["特集", "/tokushu/"],
        [`M-1グランプリ${NEXT} ラストイヤー`, HREF],
      ]}
    />
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "Article",
        headline: TITLE,
        description: DESCRIPTION,
        datePublished: PUBLISHED,
        mainEntityOfPage: `${SITE}${HREF}`,
        author: { "@type": "Organization", name: "芸人データベース" },
      }}
    />
    <h1 className="page-title">{HEADING}</h1>
    <p className="lead">
      M-1グランプリに出られるのは結成15年以内のコンビです。{NEXT}
      年の出場資格はまだ発表されていませんが、{LAST}年と同じ基準なら、
      {formedFor(NEXT)}年に結成したコンビが{NEXT}
      年にラストイヤーを迎えます。
    </p>
    <ul>
      <li>
        決勝経験があるのは<b>{names(finalists)}</b>（{LAST}
        年に出場した組のうち）
      </li>
      <li>
        準決勝が最高成績で、初の決勝を目指すのは<b>{names(semis)}</b>
      </li>
      <li>
        {LAST}年の予選に出場した{formedFor(NEXT)}年結成の組は、当サイトの登録で
        {next.length}組
      </li>
    </ul>
    <ul className="nd-chips">
      {[
        ["next", `${NEXT}年がラストイヤー`],
        ["rule", "ラストイヤーの数え方"],
        ["semifinalists", "準決勝進出組の早見表"],
        ["finished", `${LAST}年で終えた組`],
        ["after", `${NEXT + 1}年がラストイヤー`],
      ].map(([id, label]) => (
        <li key={id}>
          <a className="chip" href={`#${id}`}>
            {label}
          </a>
        </li>
      ))}
    </ul>

    <section id="next">
      <h2>{NEXT}年がラストイヤーになる見込みのコンビ</h2>
      <p>
        {formedFor(NEXT)}年結成で、{LAST}
        年の大会に出場した組です。最高成績の良い順に並べています。
      </p>
      <Acts acts={next} columns={["best", "latest"]} />
    </section>

    {absent.length > 0 && (
      <section id="absent">
        <h2>
          {formedFor(NEXT)}年結成で、{LAST}年は出場しなかったコンビ
        </h2>
        <p>
          準々決勝以上に進んだことのある組です。資格の上では{NEXT}
          年が最後の機会になる見込みですが、出場するかどうかは分かりません。
        </p>
        <Acts acts={absent} columns={["best", "lastEntry"]} />
      </section>
    )}

    <InArticleAd />

    <section id="rule">
      <h2>ラストイヤーの数え方</h2>
      <p>
        {LAST}年大会の出場資格は「結成15年以内（{formedFor(LAST)}
        年1月1日以降の結成）」でした。結成した年に15を足した年が、最後に出場できる年になります。
      </p>
      <div className="sfa-scroll">
        <table className="ly">
          <thead>
            <tr>
              <th scope="col">結成した年</th>
              <th scope="col">ラストイヤー</th>
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: 6 }, (_, i) => LAST + i).map((y) => (
              <tr key={y}>
                <th scope="row">{formedFor(y)}年</th>
                <td>
                  {y}年{y > LAST && "（見込み）"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        プロとしての活動休止期間は結成年数から除かれるため、休止していた組はこの表より後の年まで出場できる場合があります。
      </p>
    </section>

    <section id="semifinalists">
      <h2>{LAST}年の準決勝進出組のラストイヤー早見表</h2>
      <p>
        {LAST}年に準決勝以上へ進んだ組のうち、結成年が分かる
        {semifinalists.length}組です。ラストイヤーが近い順に並べています。
      </p>
      <Acts acts={semifinalists} columns={["latest", "formed", "lastYear"]} />
    </section>

    <section id="finished">
      <h2>{LAST}年でラストイヤーを終えたコンビ</h2>
      <p>
        {formedFor(LAST)}年結成で、{LAST}年の大会に出場した{finished.length}
        組です。
      </p>
      <Acts acts={finished} columns={["best", "latest"]} />
    </section>

    <section id="after">
      <h2>{NEXT + 1}年がラストイヤーになる見込みのコンビ</h2>
      <p>
        {formedFor(NEXT + 1)}年結成で、{LAST}
        年に出場し、準々決勝以上に進んだことのある組です。
      </p>
      <Acts acts={after} columns={["best", "latest"]} />
    </section>

    <section>
      <h2>集計の方法と出典</h2>
      <ul className="pf-small">
        <li>
          出場資格の出典は
          <a href="https://www.m-1gp.com/entry/" rel="noopener noreferrer">
            M-1グランプリ公式サイトのエントリー情報
          </a>
          （{LAST}年大会）です。{NEXT}
          年の出場資格が発表され、基準が変わった場合は内容を改めます。
        </li>
        <li>
          結成年はM-1グランプリ公式サイトの登録を優先し、登録がない組は所属事務所の公式プロフィールなどを使っています。そのため、コンビの詳細ページの結成年と異なる場合があります。
        </li>
        <li>
          予選の成績は公式サイトの記録（{m1Prelims.fetched_at}
          時点）です。対象は当サイトに登録のある組で、解散した組は除いています。
        </li>
      </ul>
    </section>

    <section>
      <h2>関連ページ</h2>
      <ul className="nd-chips">
        {[
          ["/tokushu/m1-2026/", "M-1グランプリ2026の結果"],
          ["/tokushu/m1-semifinals/", "M-1準決勝の記録"],
          ["/tokushu/no-finals/", "決勝未進出の実力者"],
          ["/races/m1/", "M-1グランプリ歴代決勝"],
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

export default Page
