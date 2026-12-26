import Link from "next/link"
import { FC } from "react"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { BarList, ChartFigure } from "@/components/charts"
import { InArticleAd } from "@/components/in-article-ad"
import { Photo } from "@/components/photo"
import { graph } from "@/lib/db"
import { nodeHref } from "@/lib/graph"
import { appearancesOf } from "./reasons"
import { generations, likeMinded, strongPairs, versatile } from "./insights"
import { CATEGORIES, HREF, topicHref, topics, total, type Topic } from "./model"

const PHOTOS = 5
const largest = topics.toSorted((a, b) => b.members.length - a.members.length)

export const metadata = {
  title: "芸人の趣味・特技別一覧｜野球・料理・麻雀などが好きな芸人",
  description: `吉本興業の公式プロフィールに趣味・特技が載っている芸人${total.toLocaleString()}人を、${largest
    .slice(0, 6)
    .map((t) => t.label)
    .join(
      "、"
    )}など${topics.length}種類に分けた一覧。人数ランキング、年代別の傾向、趣味が共通するコンビも掲載`,
  alternates: { canonical: HREF },
}

const EPISODES = 10
const episodes = topics
  .flatMap((topic) => appearancesOf(topic).map((a) => ({ ...a, topic })))
  .toSorted((a, b) => (a.date < b.date ? 1 : -1))
  .slice(0, EPISODES)

const css = `
.shumi-top h2 { font-size: 1.15rem; margin: 1.75rem 0 .5rem; }
.shumi-top h3 { font-size: .95rem; margin: 1.1rem 0 .4rem; }
.shumi-top section { scroll-margin-top: 7rem; }
.shumi-cards { list-style: none; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 16rem), 1fr)); gap: .75rem; }
.shumi-cards > li { position: relative; display: grid; gap: .45rem; align-content: start; padding: .8rem; background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); }
.shumi-cards > li:hover { border-color: var(--pop-text); }
.shumi-cards .head { display: flex; justify-content: space-between; align-items: baseline; gap: .5rem; font-weight: 800; }
/* 見出しのリンクをカードいっぱいに広げる */
.shumi-cards .head a::after { content: ""; position: absolute; inset: 0; }
.shumi-cards .head span { font-size: .8rem; color: var(--pop-text); white-space: nowrap; }
.shumi-cards .faces { display: flex; gap: .3rem; }
.shumi-rows { list-style: none; padding: 0; }
.shumi-rows > li { display: flex; gap: .6rem; align-items: center; padding: .55rem .25rem; border-bottom: 1px solid var(--line); }
.shumi-rows > li > span { min-width: 0; }
.shumi-rows small { display: block; color: var(--muted); font-size: .8rem; line-height: 1.7; }
`

const TopicLinks: FC<{ ts: Topic[] }> = ({ ts }) =>
  ts.map((t, i) => (
    <span key={t.slug}>
      {i > 0 && "、"}
      <Link href={topicHref(t.slug)}>{t.label}</Link>
    </span>
  ))

const Page: FC = () => (
  <div className="page shumi-top">
    <style>{css}</style>
    <Breadcrumbs
      items={[
        ["トップ", "/"],
        ["趣味・特技別", HREF],
      ]}
    />
    <h1 className="page-title">芸人の趣味・特技別一覧</h1>
    <p className="lead">
      吉本興業の公式プロフィールに趣味・特技が載っている芸人
      {total.toLocaleString()}人を、{topics.length}
      種類に分けました。最も多いのは{largest[0].label}の
      {largest[0].members.length}人で、{largest[1].label}の
      {largest[1].members.length}人、{largest[2].label}の
      {largest[2].members.length}
      人が続きます。各ページでは、芸人ごとに載せている理由（公式プロフィールの表記、「アメトーーク！」のテーマ回への出演、関連する記事）も確かめられます。人数にほかの事務所の芸人は含みません。
    </p>
    <ul className="nd-chips">
      {[
        ["#topics", "種類から探す"],
        ["#ametalk", "アメトーーク！のテーマ"],
        ["#ranking", "人数ランキング"],
        ["#generations", "年代別の傾向"],
        ["#pairs", "重なりやすい趣味"],
        ["#versatile", "多趣味な芸人"],
        ["#groups", "趣味が合うコンビ"],
      ].map(([href, label]) => (
        <li key={href}>
          <a className="chip" href={href}>
            {label}
          </a>
        </li>
      ))}
    </ul>

    <section id="topics">
      <h2>種類から探す</h2>
      {CATEGORIES.map((c, i) => (
        <section key={c}>
          {i > 0 && i % 2 === 0 && <InArticleAd />}
          <h3>{c}</h3>
          <ul className="shumi-cards">
            {topics
              .filter((t) => t.category === c)
              .map((t) => (
                <li key={t.slug}>
                  <div className="head">
                    <Link href={topicHref(t.slug)}>{t.label}</Link>
                    <span>{t.members.length}人</span>
                  </div>
                  <div className="faces">
                    {t.members
                      .filter((m) => m.photo)
                      .slice(0, PHOTOS)
                      .map((m) => (
                        <Photo key={m.id} src={m.photo} size={40} />
                      ))}
                  </div>
                  <span className="pf-muted pf-small">
                    {t.members
                      .filter((m) => m.photo)
                      .slice(0, PHOTOS)
                      .map((m) => m.name)
                      .join("、")}
                    ほか
                  </span>
                </li>
              ))}
          </ul>
        </section>
      ))}
    </section>

    <InArticleAd />

    <section id="ametalk">
      <h2>「アメトーーク！」で語られた趣味・特技</h2>
      <ul className="shumi-rows">
        {episodes.map((e) => (
          <li key={e.url + e.topic.slug + e.theme}>
            <span>
              <Link href={`${topicHref(e.topic.slug)}#ametalk`}>
                {e.topic.label}
              </Link>
              <small>
                <time dateTime={e.date}>{e.date.replaceAll("-", "/")}</time>{" "}
                <a href={e.url} target="_blank" rel="noopener noreferrer">
                  「{e.theme}」
                </a>{" "}
                出演：
                {e.people.map((id, i) => (
                  <span key={id}>
                    {i > 0 && "、"}
                    <Link href={nodeHref(id)}>
                      {graph.nodes.get(id)?.label ?? id}
                    </Link>
                  </span>
                ))}
              </small>
            </span>
          </li>
        ))}
      </ul>
      <p className="pf-muted pf-small">
        テーマの合う回の新しいものから{EPISODES}
        件です。出典はWEBザテレビジョンの放送内容一覧で、当サイトに登録のある出演者だけを載せています。聞き役やゲストとしての出演も含みます。
      </p>
    </section>

    <section id="ranking">
      <h2>芸人に多い趣味・特技ランキング</h2>
      <div className="ch-grid">
        <ChartFigure title="挙げている芸人の人数（上位15種類）">
          <BarList
            unit="人"
            items={largest.slice(0, 15).map((t) => [t.label, t.members.length])}
          />
        </ChartFigure>
      </div>
      <p className="pf-muted pf-small">
        1人が複数の種類に入ることがあります。スポーツには観戦・応援が趣味の人も含みます。ギャンブルは競馬やパチンコなどをまとめた人数です。
      </p>
    </section>

    <InArticleAd />

    <section id="generations">
      <h2>生まれた年代別に多い趣味・特技</h2>
      <div className="ch-grid">
        {generations.map((g) => (
          <ChartFigure
            key={g.decade}
            title={`${g.decade}生まれ（${g.people}人）`}
          >
            <BarList
              unit="%"
              items={g.top.map(({ topic, percent }) => [topic.label, percent])}
            />
          </ChartFigure>
        ))}
      </div>
      <p className="pf-muted pf-small">
        このページの種類のどれかに入り、生年月日の分かる芸人のうち、それぞれを挙げている人の割合です。人数の少ない年代は省いています。
      </p>
    </section>

    <section id="pairs">
      <h2>重なりやすい趣味・特技</h2>
      <p>
        片方を挙げている人が、もう片方も挙げている割合の高い組み合わせです。
      </p>
      <ul className="shumi-rows">
        {strongPairs().map(({ from, topic, count, lift }) => (
          <li key={`${from.slug}-${topic.slug}`}>
            <span>
              <Link href={topicHref(from.slug)}>{from.label}</Link> ×{" "}
              <Link href={topicHref(topic.slug)}>{topic.label}</Link>
              <small>
                両方を挙げている芸人は{count}人。{from.label}の芸人が
                {topic.label}も挙げている割合は、全体の{lift.toFixed(1)}倍
              </small>
            </span>
          </li>
        ))}
      </ul>
    </section>

    <section id="versatile">
      <h2>多趣味・多特技な芸人</h2>
      <p>このページの{topics.length}種類のうち、多くに当てはまる芸人です。</p>
      <ul className="shumi-rows">
        {versatile().map((m) => (
          <li key={m.id}>
            <Photo src={m.photo} size={48} />
            <span>
              <Link href={nodeHref(m.id)}>{m.name}</Link>
              {m.group && `（${m.group}）`} <b>{m.topics.length}種類</b>
              <small>
                <TopicLinks ts={m.topics} />
              </small>
            </span>
          </li>
        ))}
      </ul>
    </section>

    <section id="groups">
      <h2>趣味・特技が合うコンビ・グループ</h2>
      <p>2種類以上の趣味・特技が共通するメンバーのいる組です。</p>
      <ul className="shumi-rows">
        {likeMinded().map((g) => (
          <li key={g.id}>
            {g.members.map((m) => (
              <Photo key={m.id} src={m.photo} size={48} />
            ))}
            <span>
              <Link href={nodeHref(g.id)}>{g.name}</Link>（
              {g.members.map((m) => m.name).join("・")}）
              <small>
                共通：
                <TopicLinks ts={g.topics} />
              </small>
            </span>
          </li>
        ))}
      </ul>
    </section>
  </div>
)

export default Page
