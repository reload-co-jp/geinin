import Link from "next/link"
import { articles, top } from "@/app/tokushu/[slug]/model"
import { css, leaders, Section } from "@/app/tokushu/shared"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { InArticleAd } from "@/components/in-article-ad"
import { JsonLd } from "@/components/json-ld"
import {
  counts,
  elsewhere,
  HREF,
  PERIOD,
  recent,
  RECENT_FROM,
  TITLE,
  winners,
} from "./model"

const SITE = "https://geinin.reload.co.jp"
const PUBLISHED = "2026-12-23"
const HEADING = TITLE.split("｜")[0]

const often = recent.filter((r) => r.value >= 3)
const champions = winners.filter((r) => r.detail.includes(" 優勝"))
const DESCRIPTION = `M-1グランプリ・キングオブコント・R-1グランプリの決勝に一度も進んでいないのに戦績のいい芸人をまとめました。準決勝進出の最多は${leaders(counts)}の${counts[0].value}回、${RECENT_FROM}年以降では${leaders(recent)}の${recent[0].value}回。ほかの大会で優勝・準優勝した組も紹介します。`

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

const Page = () => (
  <article className="page sfa">
    <style>{css}</style>
    <Breadcrumbs
      items={[
        ["トップ", "/"],
        ["賞レース", "/races/"],
        ["決勝未進出の実力者", HREF],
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
      M-1グランプリ・キングオブコント・R-1グランプリの決勝には一度も進んでいないものの、準決勝の常連だったり、ほかの大会で優勝していたりする芸人がいます。
      {PERIOD.from}〜{PERIOD.to}
      年の記録から、決勝の舞台にあと一歩の実力者をまとめました。
    </p>
    <ul>
      <li>
        準決勝進出の最多は<b>{leaders(counts)}</b>の{counts[0].value}回
      </li>
      <li>
        {RECENT_FROM}年以降の最多は<b>{leaders(recent)}</b>の{recent[0].value}回
      </li>
      <li>
        3大会の決勝を経験せずに、ほかの大会で優勝したのは
        <b>{champions.length}組</b>
      </li>
    </ul>
    <ul className="nd-chips">
      {[
        ["recent", "最近の準決勝常連"],
        ["count", "歴代の最多進出"],
        ["others", "ほかの大会で優勝・準優勝"],
        ["elsewhere", "メンバーは決勝経験あり"],
      ].map(([id, label]) => (
        <li key={id}>
          <a className="chip" href={`#${id}`}>
            {label}
          </a>
        </li>
      ))}
    </ul>

    <Section
      id="recent"
      title={`最近の準決勝常連（${RECENT_FROM}〜${PERIOD.to}年）`}
      rows={often}
    >
      <p>
        直近5年で、3大会の準決勝に合わせて3回以上進んだ組・芸人です。決勝にいちばん近い位置にいる顔ぶれといえます。
      </p>
    </Section>

    <InArticleAd />

    <Section
      id="count"
      title={`歴代の最多は${leaders(counts)}の準決勝${counts[0].value}回`}
      rows={top(counts, 10)}
    >
      <p>
        3大会の準決勝に進んだ回数の合計です。解散した組や、現在は出場していない組も含みます。
      </p>
    </Section>
    <p>
      <Link href="/ranking/semifinals-no-final/">
        決勝未進出での準決勝進出回数ランキングの続きを見る →
      </Link>
    </p>

    <Section id="others" title="ほかの大会では優勝・準優勝" rows={winners}>
      <p>
        THE
        SECOND・ABCお笑いグランプリ・ツギクル芸人グランプリ・ダブルインパクト・おもしろ荘で優勝か準優勝の経験がある組・芸人です。並びは、これらの大会で決勝に進んだ回数の順です。
      </p>
    </Section>

    <Section
      id="elsewhere"
      title="コンビでは未進出、メンバーは決勝経験あり"
      rows={elsewhere.filter((r) => r.value >= 3)}
    >
      <p>
        コンビ・グループとしては決勝に進んでいませんが、メンバーが個人や別のコンビで3大会の決勝に立っています。上の一覧には含めず、準決勝に3回以上進んだ組をここで紹介します。回数はコンビ・グループでの準決勝進出です。
      </p>
    </Section>

    <section>
      <h2>集計の方法と出典</h2>
      <ul className="pf-small">
        <li>
          「決勝未進出」は、M-1グランプリ・キングオブコント・R-1グランプリの3大会の決勝に進んでいないことを指します。敗者復活で決勝に進んだ組は決勝経験ありとしています。
        </li>
        <li>
          THE
          MANZAIやNHK・関西の新人賞など、当サイトに結果を登録していない大会の成績は含みません。
        </li>
        <li>
          リンクのない名前は、当サイトに個別ページがない組・芸人です。これらの名前では、別の名義での決勝経験を確認しきれていない場合があります。
        </li>
        <li>
          準決勝の記録の出典は
          <a href="https://www.m-1gp.com/" rel="noopener noreferrer">
            M-1グランプリ公式サイト
          </a>
          と
          <a href="https://natalie.mu/owarai/award" rel="noopener noreferrer">
            お笑いナタリー
          </a>
          の大会ページです。
        </li>
      </ul>
    </section>

    <section>
      <h2>関連ページ</h2>
      <ul className="nd-chips">
        {articles.map((a) => (
          <li key={a.slug}>
            <Link className="chip" href={a.href}>
              {a.short}準決勝の記録まとめ
            </Link>
          </li>
        ))}
        <li>
          <Link className="chip" href="/ranking/">
            賞レースランキング
          </Link>
        </li>
      </ul>
    </section>
  </article>
)

export default Page
