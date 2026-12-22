import Link from "next/link"
import { FC } from "react"
import { Photo } from "@/components/photo"
import { graph, groupsOfPerson } from "@/lib/db"
import { nodeHref, raceId, rankLabel } from "@/lib/graph"
import { formatFetchedAt } from "@/lib/news"
import { isAbout, newsTimeline, onePerCast } from "@/lib/news-timeline"
import { resultLabel, type RaceStats } from "@/lib/race-stats"
import type { CompetitionResult } from "@/lib/types"

// 出身地・生まれ年ごとの「賞レース成績・ニュースのまとめ」。/from/ と /age/ で共用する

// 成績の表に載せる人数・記事の件数・最高順位に並べる組数の上限
const RECORD_LIMIT = 100
const NEWS_LIMIT = 20
const BEST_LIMIT = 3

const name = (id: string) => graph.nodes.get(id)?.label ?? id

const css = `
.rs { min-width: 0; }
.rs h2 { font-size: 1.15rem; margin-top: 1.75rem; }
.rs-scroll { overflow-x: auto; margin: .5rem 0; }
.rs table { width: 100%; font-size: .85rem; background: var(--surface); }
.rs th, .rs td { padding: .4rem .6rem; border-bottom: 1px solid var(--line); text-align: left; }
.rs th { white-space: nowrap; }
.rs .n { text-align: right; white-space: nowrap; }
.rs .who { display: flex; gap: .5rem; align-items: center; min-width: 8rem; }
.rs .best { min-width: 11rem; }
.rs-news { list-style: none; padding: 0; }
.rs-news > li { display: grid; gap: .25rem; padding: .75rem 0; border-bottom: 1px solid var(--line); }
.rs-news small { color: var(--muted); }
`

const RaceLink: FC<{ r: CompetitionResult }> = ({ r }) => {
  const text = `${r.competition_name}${r.year}`
  // 決勝だけに開催ページがある
  return r.stage === "決勝" ? (
    <Link href={nodeHref(raceId(r.competition_name, r.year))}>{text}</Link>
  ) : (
    text
  )
}

// 一覧ページからまとめへの導線。主な数字を添える
export const SummaryLink: FC<{
  stats: RaceStats
  href: string
  name: string
}> = ({ stats, href, name }) => (
  <p>
    {stats.finalists > 0 &&
      `賞レースの決勝進出者は${stats.finalists.toLocaleString()}人、優勝は${stats.wins.toLocaleString()}回。`}
    <Link href={href}>{name}の賞レース成績・ニュースまとめ →</Link>
  </p>
)

// ページの description に使う一文
export const summaryDescription = (stats: RaceStats, label: string) =>
  stats.finalists > 0
    ? `${label}の賞レース成績とニュースのまとめ。決勝進出${stats.finalists}人・のべ${stats.entries}回、優勝${stats.wins}回。${stats.records
        .slice(0, 5)
        .map(
          (p) =>
            `${name(p.id)}（${p.best.competition_name}${p.best.year} ${resultLabel(p.best)}）`
        )
        .join("・")}など、芸人ごとの最高成績と最新ニュースを掲載`
    : `${label}の賞レース成績とニュースのまとめ`

// people は1人分の芸人ノード id の組（lib/race-stats.ts と同じ）
export const RaceSummary: FC<{
  stats: RaceStats
  people: string[][]
}> = ({ stats, people }) => {
  const timeline = newsTimeline()
  // 本人と、いま所属しているコンビ・グループの記事
  const ids = new Set(
    people
      .flat()
      .flatMap((id) => [
        id,
        ...(groupsOfPerson.get(id.slice(2)) ?? [])
          .filter((m) => m.status === "current")
          .map((m) => `g:${m.group_id}`),
      ])
  )
  const news = onePerCast(
    timeline.articles.flatMap((a) => {
      const nodes = a.nodes.filter((id) => ids.has(id) && isAbout(id, a.title))
      return nodes.length ? [{ ...a, nodes }] : []
    })
  ).slice(0, NEWS_LIMIT)
  const tiles: [string, number, string][] = [
    ["決勝進出者", stats.finalists, "人"],
    ["決勝進出のべ", stats.entries, "回"],
    ["優勝", stats.wins, "回"],
    ["優勝経験者", stats.champions, "人"],
  ]
  return (
    <div className="rs">
      <style>{css}</style>
      <h2>賞レース成績の統計</h2>
      {stats.finalists > 0 ? (
        <>
          <div className="pf-stats">
            {tiles.map(([label, n, unit]) => (
              <div key={label} className="pf-stat">
                <div className="pf-stat-label">{label}</div>
                <span className="num">{n.toLocaleString()}</span>
                <span className="pf-stat-unit">{unit}</span>
              </div>
            ))}
          </div>
          <div className="rs-scroll">
            <table>
              <thead>
                <tr>
                  <th scope="col">大会</th>
                  <th scope="col" className="n">
                    決勝進出者
                  </th>
                  <th scope="col" className="n">
                    のべ
                  </th>
                  <th scope="col" className="n">
                    優勝
                  </th>
                  <th scope="col">最高順位</th>
                </tr>
              </thead>
              <tbody>
                {stats.competitions.map((c) => (
                  <tr key={c.slug}>
                    <th scope="row">
                      <Link href={`/races/${c.slug}/`}>{c.name}</Link>
                    </th>
                    <td className="n">{c.people}人</td>
                    <td className="n">{c.entries}回</td>
                    <td className="n">{c.wins}回</td>
                    <td className="best">
                      {c.best ? (
                        <>
                          <b>{rankLabel(c.best.rank)}</b>{" "}
                          {c.best.results.slice(0, BEST_LIMIT).map((r, i) => (
                            <span key={r.id}>
                              {i > 0 && "、"}
                              <Link href={nodeHref(r.entrant_id)}>
                                {name(r.entrant_id)}
                              </Link>
                              （{r.year}）
                            </span>
                          ))}
                          {c.best.results.length > BEST_LIMIT &&
                            `ほか${c.best.results.length - BEST_LIMIT}回`}
                        </>
                      ) : (
                        <span className="pf-muted">順位の登録なし</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <p>賞レースの決勝に進んだ芸人は登録されていません。</p>
      )}
      {stats.m1Stages.length > 0 && (
        <>
          <h3 className="pf-section">M-1グランプリの最高到達段階</h3>
          <div className="rs-scroll">
            <table style={{ width: "auto" }}>
              <thead>
                <tr>
                  <th scope="col">段階</th>
                  <th scope="col" className="n">
                    人数
                  </th>
                </tr>
              </thead>
              <tbody>
                {stats.m1Stages.map((s) => (
                  <tr key={s.stage}>
                    <th scope="row">{s.stage}</th>
                    <td className="n">{s.people.toLocaleString()}人</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      <p className="pf-muted pf-small">
        当サイトに登録されている結果だけを集計しています。ピンでの出場と、所属した（解散・脱退したものを含む）コンビ・グループでの出場を合わせ、のべ回数と優勝回数は同じ組の複数人が該当しても1回と数えます。予選の結果はM-1グランプリのみです。
      </p>

      {stats.records.length > 0 && (
        <>
          <h2>芸人ごとの最高成績</h2>
          <div className="rs-scroll">
            <table>
              <thead>
                <tr>
                  <th scope="col">芸人</th>
                  <th scope="col">最高成績</th>
                  <th scope="col" className="n">
                    決勝
                  </th>
                  <th scope="col" className="n">
                    優勝
                  </th>
                </tr>
              </thead>
              <tbody>
                {stats.records.slice(0, RECORD_LIMIT).map((p) => (
                  <tr key={p.id}>
                    <td>
                      <span className="who">
                        <Photo src={graph.nodes.get(p.id)?.photo} size={40} />
                        <Link href={nodeHref(p.id)}>{name(p.id)}</Link>
                      </span>
                    </td>
                    <td className="best">
                      <b>{resultLabel(p.best)}</b> <RaceLink r={p.best} />
                      {p.best.entrant_id.startsWith("g:") && (
                        <span className="pf-muted">
                          （{name(p.best.entrant_id)}）
                        </span>
                      )}
                    </td>
                    <td className="n">{p.finals}回</td>
                    <td className="n">{p.wins}回</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {stats.records.length > RECORD_LIMIT && (
            <p className="pf-muted pf-small">
              上位{RECORD_LIMIT}人を掲載（成績のある芸人は
              {stats.records.length.toLocaleString()}人）。
            </p>
          )}
        </>
      )}

      <h2>ニュースまとめ</h2>
      {news.length > 0 ? (
        <>
          <ul className="rs-news">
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
                      <Link href={nodeHref(id)}>{name(id)}</Link>
                    </span>
                  ))}
                </small>
              </li>
            ))}
          </ul>
          <p className="pf-muted pf-small">
            Google News（{formatFetchedAt(timeline.fetchedAt)}{" "}
            取得）。見出しに芸人名やコンビ名のある記事を新しい順に、同じ顔ぶれの記事は最新の1件だけ載せています。同名の芸人がいる場合や、本人の記事か見出しから判断できない場合は載せていません。
          </p>
        </>
      ) : (
        <p>関連するニュースはありません。</p>
      )}
    </div>
  )
}
