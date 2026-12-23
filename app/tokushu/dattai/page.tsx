import Link from "next/link"
import { FC } from "react"
import { entityHref } from "@/app/ranking/shared"
import { css, Section } from "@/app/tokushu/shared"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { InArticleAd } from "@/components/in-article-ad"
import { JsonLd } from "@/components/json-ld"
import {
  comebacks,
  FIRST_YEAR,
  groupCount,
  HREF,
  left,
  older,
  recent,
  thisYear,
  TITLE,
  YEAR,
  type Left,
} from "./model"

const SITE = "https://geinin.reload.co.jp"
const PUBLISHED = "2026-12-23"
const HEADING = TITLE.split("｜")[0]
const DESCRIPTION = `コンビ・トリオから脱退したお笑い芸人${left.length}人を、時期・残った組のその後とともに一覧。${YEAR}年は${thisYear
  .map((l) => `${l.group.name}の${l.name}`)
  .join("、")}が離れました。脱退後に賞レースの決勝へ進んだ組も紹介します。`

const listCss = `
.dt { list-style: none; padding: 0; margin: .75rem 0; display: grid; }
.dt li { padding: .6rem .25rem; border-bottom: 1px solid var(--line); overflow-wrap: anywhere; }
.dt small { display: block; color: var(--muted); font-size: .8rem; }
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

const Name: FC<{ id: string | null; name: string }> = ({ id, name }) =>
  id ? <Link href={entityHref({ id })!}>{name}</Link> : name

const GroupName: FC<{ row: Left }> = ({ row }) => (
  <>
    <Name {...row.group} />
    {row.oldName && `（当時は${row.oldName}）`}
  </>
)

const Rows: FC<{ rows: Left[] }> = ({ rows }) => (
  <ul className="dt">
    {rows.map((l) => (
      <li key={l.key}>
        <b>
          <Name id={l.id} name={l.name} />
        </b>{" "}
        ← <GroupName row={l} />
        <small>{l.date}</small>
        <div className="pf-small">{l.note}</div>
        <small>
          出典:{" "}
          {l.sources.map((s, i) => (
            <span key={s.id}>
              {i > 0 && "、"}
              {s.source_url ? (
                <a href={s.source_url} target="_blank" rel="noreferrer">
                  {s.source_name}
                </a>
              ) : (
                s.source_name
              )}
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
        ["脱退したメンバー", HREF],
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
      組は解散せず、メンバーだけが離れる。そんな「脱退」を経験したコンビ・トリオなど
      {groupCount}組と、離れた{left.length}
      人をまとめました。本人のその後と、残った組の歩みをたどります。
    </p>
    <ul>
      <li>
        {YEAR}年に組を離れたのは<b>{thisYear.length}人</b>
      </li>
      <li>
        メンバーが抜けた後に賞レースの決勝へ進んだのは
        <b>{comebacks.length}組</b>。最高成績は{comebacks[0].group.name}の
        {comebacks[0].finals}
      </li>
    </ul>
    <ul className="nd-chips">
      {[
        ["this-year", `${YEAR}年の脱退`],
        ["comeback", "脱退後に決勝へ"],
        ["recent", "近年の脱退"],
        ["older", "それ以前の脱退"],
      ].map(([id, label]) => (
        <li key={id}>
          <a className="chip" href={`#${id}`}>
            {label}
          </a>
        </li>
      ))}
    </ul>

    <Section id="this-year" title={`${YEAR}年に脱退したメンバー`}>
      <p>
        新しい順です。契約の終了・解除によって組を離れた人も含みます。日付は脱退した日で、分からない場合は発表された日です。
      </p>
      <Rows rows={thisYear} />
    </Section>

    <InArticleAd />

    <Section id="comeback" title="メンバーが抜けた後に決勝へ進んだ組">
      <p>
        脱退の後に、残った顔ぶれや新しいメンバーを加えた体制で賞レースの決勝に進んだ組です。最高順位の高い順に並べ、最後の脱退より後の成績だけを載せています。
      </p>
      <ul className="dt">
        {comebacks.map((c) => (
          <li key={c.key}>
            <b>
              <Name {...c.group} />
            </b>
            <small>{c.finals}</small>
            <small>
              離れたメンバー: <Name id={c.id} name={c.name} />（{c.date}）
            </small>
          </li>
        ))}
      </ul>
    </Section>

    <Section id="recent" title="近年の脱退（2023〜2025年）">
      <Rows rows={recent} />
    </Section>

    <InArticleAd />

    <Section id="older" title="それ以前の脱退">
      <p>
        いまはコンビとして知られる組にも、結成当初はトリオだった例があります。{" "}
        {FIRST_YEAR}
        年以降の脱退と、時期のはっきりしない結成初期の脱退を載せています。
      </p>
      <Rows rows={older} />
    </Section>

    <section>
      <h2>掲載の基準と出典</h2>
      <ul className="pf-small">
        <li>
          当サイトに登録のある組のうち、報道・事務所の発表・Wikipediaの記事で脱退を確認できた例だけを載せています。すべての脱退の一覧ではありません。
        </li>
        <li>
          全員が離れて組が終わった場合は「解散」として、
          <Link href="/tokushu/kaisan/">解散したコンビ・トリオ</Link>
          の記事で扱っています。脱退の後に解散した組は、両方に載ることがあります。
        </li>
        <li>
          名前は現在登録している芸名・コンビ名を基本とし、登録のない人は在籍当時の芸名で載せています。
        </li>
      </ul>
    </section>

    <section>
      <h2>関連ページ</h2>
      <ul className="nd-chips">
        {[
          ["/tokushu/kaisan/", "解散したコンビ・トリオ"],
          ["/ranking/people/", "芸人別の決勝進出回数"],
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
