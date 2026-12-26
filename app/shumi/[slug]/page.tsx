import Link from "next/link"
import { notFound } from "next/navigation"
import { AdSplit } from "@/components/ad-split"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { BarList, ChartFigure } from "@/components/charts"
import { CrossLinks } from "@/components/cross-links"
import { InArticleAd } from "@/components/in-article-ad"
import { Photo } from "@/components/photo"
import { graph } from "@/lib/db"
import { nodeHref } from "@/lib/graph"
import { resultLabel } from "@/lib/race-stats"
import {
  decades,
  details,
  newsByPerson,
  prefecturesOf,
  relatedTopics,
  topicNews,
  topicStats,
} from "../insights"
import { Reasons, reasonCss } from "../reason-list"
import {
  ametalkFetchedAt,
  appearancesBy,
  appearancesOf,
  notesBy,
  others,
} from "../reasons"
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
      .join(
        "・"
      )}ほか。公式プロフィールの表記と所属コンビ、アメトーーク！の出演回など載せている理由、賞レース成績、年代・出身地の傾向も掲載`,
    alternates: { canonical: topicHref(t.slug) },
  }
}

const css = `
.shumi { list-style: none; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr)); gap: .7rem 1rem; }
.shumi li { display: flex; gap: .5rem; align-items: center; }
.shumi li > span { min-width: 0; overflow-wrap: anywhere; }
.shumi small { display: block; color: var(--muted); font-size: .75rem; line-height: 1.5; }
.shumi-stars { list-style: none; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 17rem), 1fr)); gap: .75rem; }
.shumi-stars li { display: flex; gap: .7rem; padding: .7rem; background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); }
.shumi-stars li > span { min-width: 0; overflow-wrap: anywhere; }
.shumi-stars small { display: block; color: var(--muted); font-size: .78rem; line-height: 1.6; }
.shumi-stars b { color: var(--pop-text); }
.shumi-quotes { list-style: none; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 17rem), 1fr)); gap: .75rem; }
.shumi-quotes li { padding: .2rem 0 .2rem .8rem; border-left: 3px solid var(--pop); overflow-wrap: anywhere; }
.shumi-quotes small { display: block; font-size: .8rem; }
.shumi-page .pf-muted.pf-small { margin-top: .6rem; }
.shumi-news { list-style: none; padding: 0; }
.shumi-news li { display: grid; gap: .2rem; padding: .7rem 0; border-bottom: 1px solid var(--line); }
.shumi-news small { color: var(--muted); }
.shumi-page h2 { font-size: 1.15rem; margin: 1.5rem 0 .5rem; }
.shumi-page section { scroll-margin-top: 7rem; }
`

const STARS = 8
const labelOf = (id: string) => graph.nodes.get(id)?.label ?? id

const MAX_WORDS = 60
const short = (s: string) =>
  s.length > MAX_WORDS ? `${s.slice(0, MAX_WORDS)}…` : s

const Page = async ({ params }: Props) => {
  const t = topicBySlug.get((await params).slug)
  if (!t) notFound()
  const stats = topicStats(t)
  const byId = new Map(t.members.map((m) => [m.id, m]))
  const stars = stats.records
    .filter((r) => r.finals > 0)
    .slice(0, STARS)
    .map((r) => ({ ...r, member: byId.get(r.id)! }))
  const quotes = details(t)
  const related = relatedTopics(t)
  const news = topicNews(t)
  const newsOf = newsByPerson(t)
  const episodes = appearancesOf(t)
  const guests = others(t)
  const ages = decades(t.members)
  const prefs = prefecturesOf(t.members)
  const tiles: [string, number, string][] = [
    ["芸人", t.members.length, "人"],
    ...t.sections
      .filter((s) => s.key === "skill")
      .map((s): [string, number, string] => [
        "特技に挙げる人",
        s.members.length,
        "人",
      ]),
    ["賞レース決勝進出者", stats.finalists, "人"],
    ["賞レース優勝経験者", stats.champions, "人"],
  ]
  return (
    <div className="page shumi-page">
      <style>{css + reasonCss}</style>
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
        を挙げている芸人です。賞レース成績や共演の多い順に並べ、名前の下に載せている理由（公式プロフィールの表記、テーマの合う番組への出演、関連する記事）を添えています。両方に挙げている人は特技に入れています。ほかの事務所の芸人は、番組や記事で確認できた人だけを分けて載せています。
      </p>
      <div className="pf-stats">
        {tiles.map(([label, n, unit]) => (
          <div key={label} className="pf-stat">
            <div className="pf-stat-label">{label}</div>
            <span className="num">{n.toLocaleString()}</span>
            <span className="pf-stat-unit">{unit}</span>
          </div>
        ))}
      </div>
      <ul className="nd-chips">
        {stars.length > 0 && (
          <li>
            <a className="chip" href="#stars">
              賞レースで活躍した芸人
            </a>
          </li>
        )}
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
        {episodes.length > 0 && (
          <li>
            <a className="chip" href="#ametalk">
              アメトーーク！のテーマ回
            </a>
          </li>
        )}
        <li>
          <a className="chip" href="#trend">
            年代・出身地
          </a>
        </li>
        {news.length > 0 && (
          <li>
            <a className="chip" href="#news">
              ニュース
            </a>
          </li>
        )}
      </ul>
      {stars.length > 0 && (
        <section id="stars">
          <h2>{t.label}が趣味・特技で、賞レースで活躍した芸人</h2>
          <ul className="shumi-stars">
            {stars.map(({ id, best, finals, wins, member }) => (
              <li key={id}>
                <Photo src={member.photo} size={72} />
                <span>
                  <Link href={nodeHref(id)}>{member.name}</Link>
                  {member.group && `（${member.group}）`}
                  <small>{short(member.words.join("、"))}</small>
                  <small>
                    <b>
                      {best.competition_name}
                      {best.year} {resultLabel(best)}
                    </b>
                    {best.entrant_id.startsWith("g:") &&
                      labelOf(best.entrant_id) !== member.group &&
                      `（${labelOf(best.entrant_id)}）`}
                  </small>
                  <small>
                    決勝進出{finals}回{wins > 0 && `・優勝${wins}回`}
                  </small>
                </span>
              </li>
            ))}
          </ul>
          <p className="pf-muted pf-small">
            当サイトに登録されている賞レースの最高成績の良い順です。解散・脱退した組での成績も含みます。
          </p>
        </section>
      )}
      {quotes.length > 0 && (
        <section id="details">
          <h2>{t.label}のこだわり・実績</h2>
          <ul className="shumi-quotes">
            {quotes.map(({ member, word }) => (
              <li key={member.id}>
                「{word}」
                <small>
                  <Link href={nodeHref(member.id)}>{member.name}</Link>
                  {member.group && `（${member.group}）`}
                </small>
              </li>
            ))}
          </ul>
          <p className="pf-muted pf-small">
            公式プロフィールの趣味・特技欄の表記から、経歴や記録などの補足があるものを抜き出しました。内容は掲載時点のものです。
          </p>
        </section>
      )}
      {t.sections.map((s, i) => (
        <section key={s.key} id={s.key}>
          {i === 1 && <InArticleAd />}
          <h2>{s.title}</h2>
          <AdSplit items={s.members} size={50}>
            {(part) => (
              <ul className="shumi">
                {part.map((m) => (
                  <li key={m.id}>
                    <Photo src={m.photo} size={44} />
                    <span>
                      <Link href={nodeHref(m.id)}>{m.name}</Link>
                      {m.group && `（${m.group}）`}
                      <Reasons
                        member={m}
                        tv={appearancesBy(t, m.id)}
                        notes={notesBy(t, m.id)}
                        news={newsOf.get(m.id)}
                      />
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </AdSplit>
        </section>
      ))}
      {episodes.length > 0 && (
        <section id="ametalk">
          <h2>{t.label}がテーマの「アメトーーク！」</h2>
          <ul className="shumi-news">
            {episodes.map((a) => (
              <li key={a.url + a.theme}>
                <small>
                  <time dateTime={a.date}>{a.date.replaceAll("-", "/")}</time>{" "}
                  放送
                  {a.source && `（出演者は${a.source}より）`}
                </small>
                <a href={a.url} target="_blank" rel="noopener noreferrer">
                  「{a.theme}」
                </a>
                <small>
                  出演：
                  {a.people.map((id, i) => (
                    <span key={id}>
                      {i > 0 && "、"}
                      <Link href={nodeHref(id)}>{labelOf(id)}</Link>
                    </span>
                  ))}
                </small>
              </li>
            ))}
          </ul>
          <p className="pf-muted pf-small">
            WEBザテレビジョンの放送内容一覧（{ametalkFetchedAt}
            取得、2018年以降）から、テーマの合う回を選びました。当サイトに登録があり、名前から本人と分かる出演者だけを載せています。聞き役やゲストとしての出演も含みます。
          </p>
        </section>
      )}
      {guests.length > 0 && (
        <section id="guests">
          <h2>{t.label}の番組・記事に登場した、ほかの芸人</h2>
          <p>
            吉本興業の公式プロフィールの趣味・特技欄からは確認できないものの、ほかの事務所の公式プロフィールや、くわしい芸人として紹介した記事、番組のテーマ回への出演がある芸人です。番組は聞き役やゲストの場合もあり、本人の趣味・特技とは限りません。上の人数や集計には含めていません。
          </p>
          <ul className="shumi">
            {guests.map((m) => (
              <li key={m.id}>
                <Photo src={m.photo} size={44} />
                <span>
                  <Link href={nodeHref(m.id)}>{m.name}</Link>
                  {m.group && `（${m.group}）`}
                  <Reasons
                    tv={m.appearances}
                    notes={m.notes}
                    news={newsOf.get(m.id)}
                  />
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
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
      <section id="trend">
        <h2>{t.label}が趣味・特技の芸人の年代・出身地</h2>
        <div className="ch-grid">
          {ages.length > 0 && (
            <ChartFigure title="生まれた年代">
              <BarList unit="人" items={ages} />
            </ChartFigure>
          )}
          {prefs.length > 0 && (
            <ChartFigure title={`出身地（上位${prefs.length}）`}>
              <BarList unit="人" items={prefs} />
            </ChartFigure>
          )}
        </div>
        <p className="pf-muted pf-small">
          生年月日・出身地の分かる芸人だけを数えています。
        </p>
      </section>
      {related.length > 0 && (
        <section id="related">
          <h2>{t.label}と一緒に挙げられやすい趣味・特技</h2>
          <ul>
            {related.map(({ topic, count, lift }) => (
              <li key={topic.slug}>
                <Link href={topicHref(topic.slug)}>{topic.label}</Link> {count}
                人
                <span className="pf-muted pf-small">
                  （挙げる割合は全体の{lift.toFixed(1)}倍）
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {news.length > 0 && (
        <section id="news">
          <h2>{t.label}に関する芸人のニュース</h2>
          <ul className="shumi-news">
            {news.map((a) => (
              <li key={a.link}>
                <small>
                  <time dateTime={a.date}>{a.date.replaceAll("-", "/")}</time>{" "}
                  {a.source}
                </small>
                <a href={a.link} target="_blank" rel="noopener noreferrer">
                  {a.title}
                </a>
                <small>
                  {a.nodes.map((id, i) => (
                    <span key={id}>
                      {i > 0 && "・"}
                      <Link href={nodeHref(id)}>{labelOf(id)}</Link>
                    </span>
                  ))}
                </small>
              </li>
            ))}
          </ul>
          <p className="pf-muted pf-small">
            Google Newsから取得した、このページの芸人の記事のうち、見出しに
            {t.label}
            に関する語があるものです。
          </p>
        </section>
      )}
      <CrossLinks
        name={`${t.label}が趣味・特技の芸人`}
        ids={t.members.map((m) => m.id)}
        exclude={["shumi"]}
      />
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
