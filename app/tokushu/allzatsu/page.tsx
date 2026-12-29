import Link from "next/link"
import { FC, Fragment } from "react"
import { entityHref } from "@/app/ranking/shared"
import { featureMetadata } from "@/app/tokushu/feature"
import { css, Section } from "@/app/tokushu/shared"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { InArticleAd } from "@/components/in-article-ad"
import { JsonLd } from "@/components/json-ld"
import { Photo } from "@/components/photo"
import { CHARACTERS, ENTRANTS, HOSTS, NO_BATTLE, RULES, SOURCES } from "./data"
import {
  champion,
  editions,
  finalists,
  HREF,
  idOf,
  others,
  repeaters,
  stepped,
  TITLE,
  type Act,
} from "./model"

const SITE = "https://geinin.reload.co.jp"
const PUBLISHED = "2026-12-29"
const HEADING = "オールザッツ漫才まとめ 歴代優勝者と2026年の結果"
const DESCRIPTION = `毎日放送の年末特番「オールザッツ漫才」のまとめ。${champion.year}年のネタバトルは${champion.winner}が優勝。1996年からの歴代優勝者・準優勝の一覧、出場${ENTRANTS.length}組、歴代の司会、ルールの移り変わり、番組から生まれたキャラクターを紹介します。`

const pageCss = `
.az-acts { list-style: none; padding: 0; margin: .75rem 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 15rem), 1fr)); gap: 0 1rem; }
.az-acts li { display: grid; grid-template-columns: auto 1fr; gap: .75rem; padding: .6rem .25rem; border-bottom: 1px solid var(--line); align-items: center; }
.az-acts li > div { min-width: 0; overflow-wrap: anywhere; }
.az small { display: block; color: var(--muted); font-size: .8rem; }
.az-table { width: 100%; border-collapse: collapse; font-size: .9rem; }
.az-table th, .az-table td { padding: .4rem .35rem; border-bottom: 1px solid var(--line); text-align: left; vertical-align: top; }
.az-table td:first-child { white-space: nowrap; }
.az dt { font-weight: 700; margin-top: .75rem; }
.az dd { margin: .15rem 0 0; }
`

export const metadata = featureMetadata({
  href: HREF,
  title: TITLE,
  description: DESCRIPTION,
  published: PUBLISHED,
})

// 登録のある人・組だけリンクにする
const Name: FC<{ name: string }> = ({ name }) => {
  const id = idOf(name)
  const href = id && entityHref({ id })
  return href ? <Link href={href}>{name}</Link> : <>{name}</>
}

const Acts: FC<{ acts: Act[]; winner?: string }> = ({ acts, winner }) => (
  <ul className="az-acts">
    {acts.map((a) => (
      <li key={a.name}>
        <Photo src={a.photo} size={48} />
        <div>
          {a.name === winner && (
            <>
              <span className="sticker" data-tone="red">
                優勝
              </span>{" "}
            </>
          )}
          <b>
            <Name name={a.name} />
          </b>
          {a.best && <small>{a.best}</small>}
        </div>
      </li>
    ))}
  </ul>
)

const Page = () => (
  <article className="page sfa az">
    <style>{css + pageCss}</style>
    <Breadcrumbs
      items={[
        ["トップ", "/"],
        ["賞レース", "/races/"],
        ["小さな賞レース特集", "/tokushu/small-races/"],
        ["オールザッツ漫才", HREF],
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
      「オールザッツ漫才」は、毎日放送（MBS）が1990年から続けている年末深夜のネタ番組です。約5時間の生放送の中で行われる若手のネタバトルは、関西の若手芸人の登竜門として知られています。
    </p>
    <ul>
      <li>
        2026年の優勝は
        <b>
          <Name name={champion.winner} />
        </b>
        。M-1グランプリ2026王者の豪快キャプテン、2022年王者のイノシカチョウとの決勝を制しました
      </li>
      <li>
        ネタバトルは1996年に始まり、夏の特番を含めて{editions.length}
        回開催。2回優勝したのはアインシュタインだけです
      </li>
      <li>
        司会は2023年から4年続けて見取り図。2018年のネタバトルの優勝者でもあります
      </li>
    </ul>
    <ul className="nd-chips">
      {[
        ["2026", "2026年の結果"],
        ["history", "歴代優勝者"],
        ["stepped", "その後の王者"],
        ["rules", "ルールの変遷"],
        ["hosts", "歴代の司会"],
        ["characters", "生まれたキャラクター"],
      ].map(([id, label]) => (
        <li key={id}>
          <a className="chip" href={`#${id}`}>
            {label}
          </a>
        </li>
      ))}
    </ul>

    <Section id="2026" title="オールザッツ漫才2026の結果">
      <p>
        2026年12月28日（月）の24時40分から29時20分（29日0時40分〜5時20分）に、MBSなどで生放送されました。ネタバトル「キングオブ1分間ネタバトル」には
        {ENTRANTS.length}
        組が出場し、決勝は3組の争いに。華山が優勝し、賞金30万円を獲得しました。
      </p>
      <h3>決勝に進んだ3組</h3>
      <Acts acts={finalists} winner={champion.winner} />
      <h3>そのほかの出場者</h3>
      <Acts acts={others} />
      <p className="pf-small">
        名前の下は、当サイトに登録のある賞レースでの最高成績です。
      </p>
      <h3>ほかの企画の優勝者</h3>
      <ul>
        <li>
          <b>キングオブハダカ芸</b>: <Name name="コバタユウ" />（
          <Name name="タレンチ" />
          ）。審査委員長は、19年ぶりの出演となった
          <Name name="吉村崇" />（<Name name="平成ノブシコブシ" />）
        </li>
        <li>
          <b>キングオブエレベーター</b>:
          山下ギャンブルゴリラ（豪快キャプテン）。扉が開いてからの約10秒で笑わせる企画です
        </li>
        <li>
          <b>キングオブ大阪</b>:
          山下ギャンブルゴリラ（豪快キャプテン）。「せやねん！」でのロケの権利を懸けたクイズ企画です
        </li>
        <li>
          <b>キングオブバズ</b>: <Name name="牧尾マシマシ" />
          。番組のXでのインプレッション数を競いました
        </li>
      </ul>
    </Section>

    <InArticleAd />

    <Section id="history" title="歴代優勝者と準優勝">
      <div className="sfa-scroll">
        <table className="az-table">
          <thead>
            <tr>
              <th>回</th>
              <th>優勝</th>
              <th>準優勝</th>
            </tr>
          </thead>
          <tbody>
            {editions.map((e) => (
              <tr key={e.label}>
                <td className="num">{e.label}</td>
                <td>
                  <b>
                    <Name name={e.winner} />
                  </b>
                </td>
                <td>
                  <Name name={e.second} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="pf-small">
        「夏」は、8月にゴールデンタイムで放送された特番です。{NO_BATTLE[0]}
        年以降では、{NO_BATTLE.join("・")}
        年に優勝者を決める若手のネタバトルがありませんでした。
      </p>
      <h3>優勝・準優勝を2回以上経験した芸人</h3>
      <ul>
        {repeaters.map((r) => (
          <li key={r.name}>
            <b>
              <Name name={r.name} />
            </b>
            :{" "}
            {[
              r.wins.length > 0 &&
                `優勝${r.wins.length}回（${r.wins.join("・")}）`,
              r.seconds.length > 0 &&
                `準優勝${r.seconds.length}回（${r.seconds.join("・")}）`,
            ]
              .filter(Boolean)
              .join("、")}
          </li>
        ))}
      </ul>
      <p>クロスバー直撃は、4度の準優勝を経て2016年に初めて優勝しました。</p>
    </Section>

    <Section id="stepped" title="優勝後、大きな大会の王者になった芸人">
      <p>
        オールザッツ漫才で優勝した翌年以降に、当サイトに結果を登録している主要な大会でも優勝した人・組です。
      </p>
      <div className="sfa-scroll">
        <table className="az-table">
          <thead>
            <tr>
              <th>初優勝</th>
              <th>名前</th>
              <th>その後の優勝</th>
            </tr>
          </thead>
          <tbody>
            {stepped.map((s) => (
              <tr key={s.name}>
                <td className="num">{s.year}年</td>
                <td>
                  <Name name={s.name} />
                </td>
                <td>
                  {s.titles.map((t, i) => (
                    <Fragment key={t.href}>
                      {i > 0 && "、"}
                      <Link href={t.href}>{t.label}</Link>
                      {t.as && `（${t.as}）`}
                    </Fragment>
                  ))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        2025年は、たくろうが
        <Link href="/races/m1/2025/">M-1グランプリ2025</Link>
        の優勝から間を置かずにオールザッツ漫才も制し、同じ月に2冠を達成しました。
      </p>
    </Section>

    <InArticleAd />

    <Section id="rules" title="ネタバトルのルールの移り変わり">
      <dl>
        {RULES.map(([years, body]) => (
          <Fragment key={years}>
            <dt>{years}</dt>
            <dd>{body}</dd>
          </Fragment>
        ))}
      </dl>
    </Section>

    <Section id="hosts" title="歴代の司会">
      <div className="sfa-scroll">
        <table className="az-table">
          <thead>
            <tr>
              <th>年</th>
              <th>司会</th>
            </tr>
          </thead>
          <tbody>
            {HOSTS.map((h) => (
              <tr key={h.years}>
                <td className="num">{h.years}</td>
                <td>
                  {h.names.map((n, i) => (
                    <Fragment key={n}>
                      {i > 0 && "、"}
                      <Name name={n} />
                    </Fragment>
                  ))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="pf-small">
        年末の放送の司会です。2009年以降のアシスタントは省いています。
      </p>
    </Section>

    <Section id="characters" title="番組から広まったキャラクター・ネタ">
      <dl>
        {CHARACTERS.map(([name, body]) => (
          <Fragment key={name}>
            <dt>{name}</dt>
            <dd>{body}</dd>
          </Fragment>
        ))}
      </dl>
    </Section>

    <section>
      <h2>出典と補足</h2>
      <ul className="pf-small">
        {SOURCES.map(([label, url]) => (
          <li key={url}>
            <a href={url} rel="noopener noreferrer">
              {label}
            </a>
          </li>
        ))}
        <li>
          2025年までの優勝・準優勝、司会、ルールは主にWikipediaによります。2026年の準優勝もWikipediaの記載で、報道で確認できたのは優勝と決勝の3組です。2026年12月29日時点の内容です。
        </li>
        <li>リンクのない名前は、当サイトに個別ページがない人・組です。</li>
      </ul>
    </section>

    <section>
      <h2>関連ページ</h2>
      <ul className="nd-chips">
        {[
          ["/tokushu/small-races/", "小さな賞レース特集"],
          ["/races/small/", "小さな賞レースの結果まとめ"],
          ["/tokushu/m1-2026/", "M-1グランプリ2026 結果"],
          ["/tokushu/omoshiroso-2027/", "おもしろ荘2027"],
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
