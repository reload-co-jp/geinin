import Link from "next/link"
import { FC } from "react"
import { entityHref } from "@/app/ranking/shared"
import { top } from "@/app/tokushu/[slug]/model"
import { css, leaders, Section } from "@/app/tokushu/shared"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { InArticleAd } from "@/components/in-article-ad"
import { JsonLd } from "@/components/json-ld"
import {
  byYear,
  comebacks,
  ended,
  finalists,
  HREF,
  longest,
  PERIOD,
  restarts,
  thisYear,
  TITLE,
  upcoming,
  YEAR,
  type Restart,
} from "./model"

const SITE = "https://geinin.reload.co.jp"
const PUBLISHED = "2026-12-23"
const HEADING = TITLE.split("｜")[0]
const DESCRIPTION = `解散したお笑いコンビ・トリオ${ended.length}組を年ごとに一覧。${YEAR}年は${thisYear
  .filter((e) => finalists.some((f) => f.id === e.id))
  .slice(0, 4)
  .map((e) => e.name)
  .join(
    "・"
  )}など${thisYear.length}組が解散（予定を含む）。賞レースの決勝に進んだ解散コンビや、解散後に組んだ新コンビも紹介します。`

const listCss = `
.ks { list-style: none; padding: 0; margin: .75rem 0; display: grid; }
.ks li { padding: .6rem .25rem; border-bottom: 1px solid var(--line); overflow-wrap: anywhere; }
.ks small { display: block; color: var(--muted); font-size: .8rem; }
.ks-year { margin: 1rem 0 .3rem; font-size: 1rem; }
.ks-names { display: flex; flex-wrap: wrap; gap: .2rem .9rem; font-size: .9rem; }
.ks-names small { color: var(--muted); }
`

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

const Name: FC<{ id: string; name: string }> = ({ id, name }) => (
  <Link href={entityHref({ id })!}>{name}</Link>
)

const Restarts: FC<{ rows: Restart[] }> = ({ rows }) => (
  <ul className="ks">
    {rows.map((r) => (
      <li key={r.id}>
        <b>
          <Name {...r} />
        </b>
        （{r.from}年結成）
        {r.finals && <small>{r.finals}</small>}
        <small>
          {r.people.map((p, i) => (
            <span key={`${p.id} ${p.old.id}`}>
              {i > 0 && "、"}
              <Name {...p} />
              （元
              <Name {...p.old} />・{p.old.to}年解散）
            </span>
          ))}
        </small>
      </li>
    ))}
  </ul>
)

const Page = () => (
  <article className="page sfa">
    <style>{css + listCss}</style>
    <Breadcrumbs
      items={[
        ["トップ", "/"],
        ["解散したコンビ・トリオ", HREF],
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
      当サイトに登録のある芸人のうち、{PERIOD.from}〜{PERIOD.to}
      年に解散したコンビ・トリオなど{ended.length}
      組をまとめました。{YEAR}
      年に解散した組、賞レースで活躍した組、そして解散後に新しい相方と組んだ芸人のいまをたどります。
    </p>
    <ul>
      <li>
        {YEAR}年に解散したのは<b>{thisYear.length}組</b>（発表済みの予定を含む）
      </li>
      <li>
        賞レースの決勝進出が最も多い解散コンビは<b>{leaders(finalists)}</b>の
        {finalists[0].value}回
      </li>
      <li>
        解散を経験した芸人がいまの組で決勝に進んだのは
        <b>{comebacks.length}組</b>
      </li>
    </ul>
    <ul className="nd-chips">
      {[
        ["this-year", `${YEAR}年に解散`],
        ["finalists", "賞レースで活躍"],
        ["comeback", "解散後に決勝へ"],
        ["restart", "解散後の新コンビ"],
        ["longest", "長く続いた組"],
        ["years", "年ごとの一覧"],
      ].map(([id, label]) => (
        <li key={id}>
          <a className="chip" href={`#${id}`}>
            {label}
          </a>
        </li>
      ))}
    </ul>

    <Section
      id="this-year"
      title={`${YEAR}年に解散したコンビ・トリオ${thisYear.length}組`}
    >
      <p>
        解散日の新しい順です。年内の解散を発表している組も含みます。解散日を確認できていない組は、発表や報道のあった日を載せています。
      </p>
      <ul className="ks">
        {thisYear.map((e) => (
          <li key={e.id}>
            <b>
              <Name {...e} />
            </b>
            （{e.date}）
            <small>
              {e.from && `${e.from}年結成。`}
              {e.note}
            </small>
            {e.members.length > 0 && (
              <small>
                メンバー:{" "}
                {e.members.map((m, i) => (
                  <span key={m.id}>
                    {i > 0 && "・"}
                    <Name {...m} />
                  </span>
                ))}
              </small>
            )}
          </li>
        ))}
      </ul>
      {upcoming.map((u) => (
        <p key={u.id}>
          このほか
          <Name {...u} />
          が、{u.note}
        </p>
      ))}
    </Section>

    <InArticleAd />

    <Section
      id="finalists"
      title="賞レースの決勝に進んだ解散コンビ"
      rows={finalists.filter((r) => r.value >= 2)}
    >
      <p>
        M-1グランプリやキングオブコントなど、当サイトに登録している賞レースの決勝に2回以上進んだ組を、回数の多い順に並べました。
      </p>
    </Section>
    <p>
      決勝進出が1回の組:{" "}
      {finalists
        .filter((r) => r.value === 1)
        .map((r, i) => (
          <span key={r.id}>
            {i > 0 && "、"}
            <Name id={r.id} name={r.name} />
          </span>
        ))}
    </p>

    <Section id="comeback" title="解散を経て、いまの組で決勝へ">
      <p>
        解散した組の元メンバーが、その後に組んだコンビ・トリオで賞レースの決勝に進んだ例です。最高順位の高い順に並べ、解散後の成績だけを載せています。
      </p>
      <Restarts rows={comebacks} />
    </Section>

    <Section id="restart" title="解散後に組んだ新コンビ・トリオ">
      <p>
        元メンバーが解散した年以降に結成し、現在も登録のある組です。解散後に加入した、以前からある組も含みます。
      </p>
      <Restarts rows={restarts.filter((r) => !r.finals)} />
    </Section>

    <InArticleAd />

    <Section
      id="longest"
      title="長く続いた解散コンビ"
      rows={top(longest, 10)}
      unit="年"
    >
      <p>結成した年から解散した年までの差で数えています。</p>
    </Section>

    <section id="years">
      <h2>年ごとの解散コンビ一覧</h2>
      {byYear.map(([year, es]) => (
        <div key={year}>
          <h3 className="ks-year">
            {year}年（{es.length}組）
          </h3>
          <div className="ks-names">
            {es.map((e) => (
              <span key={e.id}>
                <Name {...e} />
                {e.from && <small> {e.from}年結成</small>}
              </span>
            ))}
          </div>
        </div>
      ))}
    </section>

    <section>
      <h2>集計の方法と出典</h2>
      <ul className="pf-small">
        <li>
          当サイトに登録があり、解散した年を確認できた組だけを載せています。すべての解散コンビの一覧ではなく、組数は年ごとの解散件数の増減を示すものではありません。
        </li>
        <li>
          解散した年の出典は、報道・事務所の発表、またはWikipediaの記事です。組ごとの出典は、それぞれの詳細ページに載せています。
        </li>
        <li>
          元メンバーの登録がない組もあり、解散後の活動をすべて網羅してはいません。
        </li>
        <li>名前は現在登録している芸名・コンビ名で載せています。</li>
      </ul>
    </section>

    <section>
      <h2>関連ページ</h2>
      <ul className="nd-chips">
        {[
          ["/ranking/people/", "芸人別の決勝進出回数"],
          ["/tokushu/dattai/", "脱退したメンバーと続いた組"],
          ["/tokushu/no-finals/", "決勝未進出の実力者"],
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

export default Page
