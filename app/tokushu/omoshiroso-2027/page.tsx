import Link from "next/link"
import { FC } from "react"
import { entityHref } from "@/app/ranking/shared"
import { css, Section } from "@/app/tokushu/shared"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { InArticleAd } from "@/components/in-article-ad"
import { JsonLd } from "@/components/json-ld"
import { Photo } from "@/components/photo"
import { GUESTS, history, PARTS, SALES } from "./data"
import { cast, HREF, kinds, picks, TITLE, yoshimoto, type Cast } from "./model"

const SITE = "https://geinin.reload.co.jp"
const PUBLISHED = "2026-12-24"
const HEADING = TITLE.split("｜")[0]
const DESCRIPTION = `2026年12月31日23時45分から放送の「おもしろ荘」に出演する12組（${cast
  .map((c) => c.name)
  .join(
    "・"
  )}）のプロフィールと賞レース成績、優勝予想。本命は${picks[0].name}。2012年からの歴代優勝者もまとめました。`

const actCss = `
.om { list-style: none; padding: 0; margin: .75rem 0; display: grid; }
.om li { display: grid; grid-template-columns: auto 1fr; gap: .75rem; padding: .75rem .25rem; border-bottom: 1px solid var(--line); }
.om li > div { min-width: 0; overflow-wrap: anywhere; }
.om p { margin: .25rem 0 0; }
.om small { display: block; color: var(--muted); font-size: .8rem; }
.om-past { width: 100%; border-collapse: collapse; font-size: .9rem; }
.om-past th, .om-past td { padding: .4rem .35rem; border-bottom: 1px solid var(--line); text-align: left; min-width: 4rem; }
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

const ActRow: FC<{ act: Cast; reason?: boolean }> = ({ act, reason }) => (
  <li>
    <Photo src={act.photo} size={56} />
    <div>
      {reason && (
        <>
          <span className="sticker" data-tone="red">
            {act.mark}
          </span>{" "}
        </>
      )}
      <b>
        {act.nodeId ? (
          <Link href={entityHref({ id: act.nodeId })!}>{act.name}</Link>
        ) : (
          act.name
        )}
      </b>
      {act.agency && <small>{act.agency}</small>}
      <p>{reason ? act.reason : act.note}</p>
      {!reason && act.best && <small>最高成績: {act.best}</small>}
    </div>
  </li>
)

const Page = () => (
  <article className="page sfa">
    <style>{css + actCss}</style>
    <Breadcrumbs
      items={[
        ["トップ", "/"],
        ["賞レース", "/races/"],
        ["おもしろ荘", "/races/omoshiroso/"],
        ["2027 出演者と優勝予想", HREF],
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
      年越しの恒例企画「おもしろ荘」（日本テレビ系「ぐるぐるナインティナイン」）でネタを披露する12組が発表されました。12組の顔ぶれとこれまでの成績を紹介し、優勝を予想します。
    </p>
    <ul>
      <li>
        放送は<b>2026年12月31日（木）23時45分〜25時59分</b>、日本テレビ系
      </li>
      <li>MCはナインティナイン。ゲストは{GUESTS.join("、")}</li>
      <li>
        当サイトの優勝予想は
        {picks.map((p, i) => (
          <span key={p.name}>
            {i > 0 && "、"}
            {p.mark}が<b>{p.name}</b>
          </span>
        ))}
      </li>
    </ul>
    <ul className="nd-chips">
      {[
        ["picks", "優勝予想"],
        ["cast", "出演者12組"],
        ["history", "歴代優勝者"],
        ["others", "ネタ以外の出演者"],
      ].map(([id, label]) => (
        <li key={id}>
          <a className="chip" href={`#${id}`}>
            {label}
          </a>
        </li>
      ))}
    </ul>

    <Section id="picks" title="優勝予想">
      <p>
        賞レースの成績とテレビでの経験に、初めて見る人への伝わりやすさを加えて選びました。放送前に立てた当サイト独自の予想で、番組の発表や関係者の情報に基づくものではありません。
      </p>
      <ul className="om">
        {picks.map((p) => (
          <ActRow key={p.name} act={p} reason />
        ))}
      </ul>
      <p>
        印を付けなかった組では、M-1グランプリで3年続けて準々決勝に進んだ太鵬と、THE
        Wで決勝を経験している足腰げんき教室も有力です。
      </p>
    </Section>

    <InArticleAd />

    <Section id="cast" title="出演者12組のプロフィールと成績">
      <p>
        五十音順です。所属で見ると、吉本興業が{yoshimoto.length}
        組で半数を占めます。
      </p>
      <ul className="om">
        {cast.map((c) => (
          <ActRow key={c.name} act={c} />
        ))}
      </ul>
    </Section>

    <InArticleAd />

    <Section id="history" title="歴代優勝者と2位・3位">
      <p>
        順位を決めるようになった2012年からの{history.length}回では、
        {kinds.map((k) => `${k.kind}が${k.count}回`).join("、")}
        優勝しています。2022年からの5回は優勝者の所属事務所がすべて異なり、吉本興業の優勝は2021年のダイヤモンドが最後です。
      </p>
      <div className="sfa-scroll">
        <table className="om-past">
          <thead>
            <tr>
              <th>年</th>
              <th>優勝</th>
              <th>2位</th>
              <th>3位</th>
            </tr>
          </thead>
          <tbody>
            {history.map((h) => (
              <tr key={h.year}>
                <td className="num">{h.year}</td>
                <td>
                  <Link href={entityHref({ id: h.nodeId })!}>{h.winner}</Link>
                </td>
                <td>{h.second}</td>
                <td>{h.third}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="pf-small">
        年は年が明けた元日の年で数えています（2026年は2025年の大晦日に始まった回）。名前は出演当時のものです。2012年と2014年の3位は、準優勝が2組いたとする資料もあります。
      </p>
    </Section>

    <Section id="others" title="ネタ以外のコーナーの出演者">
      <ul>
        <li>体の一部を使った「パーツ芸」: {PARTS.join("、")}</li>
        <li>「営業ネタメドレー」: {SALES.join("、")}</li>
      </ul>
    </Section>

    <section>
      <h2>出典と補足</h2>
      <ul className="pf-small">
        <li>
          放送日時と出演者は
          <a
            href="https://news.yahoo.co.jp/articles/c0fc1cc9b22cf2b409e6799c42abe85b6931117a"
            rel="noopener noreferrer"
          >
            お笑いナタリーの出演者発表の記事
          </a>
          （2026年12月22日配信）、最終オーディションの参加者は
          <a
            href="https://news.yahoo.co.jp/articles/279d00d2aef0c3dcd861869fbecba7b99ba91f96"
            rel="noopener noreferrer"
          >
            同じくお笑いナタリーの記事
          </a>
          によります。優勝の決め方は、どちらの記事にも書かれていません。
        </li>
        <li>
          「最高成績」は、当サイトに登録のある賞レースの記録です。THE WやUNDER5
          AWARDなど、当サイトに結果を登録していない大会は本文で触れています。これらと経歴は、各事務所の公式プロフィール、お笑いナタリー、Wikipediaの各組の記事を参照しました。
        </li>
        <li>
          歴代の2位・3位は
          <a
            href="https://u-watch.jp/column/variety/omoshiro-so-rekidai/"
            rel="noopener noreferrer"
          >
            ユーウォッチ
          </a>
          、2026年の結果は
          <a
            href="https://mdpr.jp/news/detail/4706108"
            rel="noopener noreferrer"
          >
            モデルプレス
          </a>
          によります。
        </li>
      </ul>
    </section>

    <section>
      <h2>関連ページ</h2>
      <ul className="nd-chips">
        {[
          ["/races/omoshiroso/", "おもしろ荘の歴代決勝"],
          ["/tokushu/no-finals/", "決勝未進出の実力者"],
          ["/tokushu/m1-2026/", "M-1グランプリ2026 結果"],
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
