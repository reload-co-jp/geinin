import Link from "next/link"
import { Fragment } from "react"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { InArticleAd } from "@/components/in-article-ad"
import { JsonLd } from "@/components/json-ld"
import { Photo } from "@/components/photo"
import { db, graph, groupById } from "@/lib/db"
import { nodeHref } from "@/lib/graph"
import { EVENT, finalists, RESULT, SOURCES } from "./data"
import {
  champions,
  estimate,
  FACTOR_LABELS,
  historyStats,
  REVIVAL_SHARE,
  timeline,
  WEIGHTS,
  YEAR,
  type Cell,
} from "./model"
import s from "./lp.module.css"

const rs = db.competitionResults
const estimates = estimate(rs, finalists)
const nameOf = (nodeId: string) =>
  finalists.find((f) => f.nodeId === nodeId)?.name ?? nodeId
const favorite = nameOf(estimates[0].nodeId)
const rival = nameOf(estimates[1].nodeId)

const champion = graph.nodes.get(RESULT.champion)?.label ?? RESULT.champion
// 決勝の順位（1〜3位は最終決戦、4位以下はファーストラウンドの得点順）
const finalRanks = rs
  .filter(
    (r) =>
      r.competition_name === "M-1グランプリ" &&
      r.year === YEAR &&
      r.stage === "決勝" &&
      r.rank
  )
  .toSorted((a, b) => a.rank! - b.rank!)
const scoreOf = new Map(
  RESULT.firstRound.map((r, i) => [r.nodeId, { ...r, order: i + 1 }])
)
const votesOf = new Map(RESULT.finalVotes.map((v) => [v.nodeId, v.votes]))
const forecastRank = (nodeId: string) =>
  estimates.findIndex((e) => e.nodeId === nodeId) + 1

// 検索で狙う語（M-1 2026・結果・優勝・優勝予想）をタイトルの前半に置く
const TITLE = `【M-1 2026 結果】優勝は${champion}｜決勝10組の順位・得点と優勝予想の答え合わせ`
const DESCRIPTION = `M-1グランプリ2026（12月20日決勝）は${champion}が最終決戦で6票を集めて優勝。準優勝は真空ジェシカ、3位は敗者復活のちゃんぴおんず。決勝10組の順位とファーストラウンドの得点、最終決戦の票に加え、決勝前に戦績データで算出した9組の優勝確率と歴代王者の傾向もまとめて解説`
const PATH = `/tokushu/m1-${YEAR}/`
const SITE = "https://geinin.reload.co.jp"
const PUBLISHED = "2026-12-04"
const MODIFIED = "2026-12-21"

export const metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: PATH },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    type: "article",
    url: PATH,
    publishedTime: PUBLISHED,
    modifiedTime: MODIFIED,
  },
  twitter: { title: TITLE, description: DESCRIPTION },
}

const YEARS = Array.from({ length: YEAR - 2015 + 1 }, (_, i) => 2015 + i)
const formedYear = (nodeId: string) =>
  Number(
    String(groupById.get(nodeId.slice(2))?.formation_date ?? "").slice(0, 4)
  ) || null
const label = (nodeId: string) => graph.nodes.get(nodeId)?.label ?? nodeId
const pct = (p: number) => `${(p * 100).toFixed(1)}%`

const estimateOf = new Map(estimates.map((e) => [e.nodeId, e]))
const maxProb = Math.max(...estimates.map((e) => e.prob), REVIVAL_SHARE)
// 歴代の傾向は予想を出した時点（決勝の前）のデータで数える
const prior = rs.filter((r) => r.year < YEAR)
const champs = champions(prior, formedYear)
const history = historyStats(prior)
const bestRank = (nodeId: string) =>
  Math.min(
    ...prior
      .filter(
        (r) =>
          r.competition_name === "M-1グランプリ" &&
          r.stage === "決勝" &&
          r.entrant_id === nodeId &&
          r.rank
      )
      .map((r) => r.rank!)
  )

// よくある質問。本文と FAQPage の構造化データの両方に使う
const FAQ: [string, string][] = [
  [
    `M-1グランプリ${YEAR}の優勝は？`,
    `${champion}。最終決戦で審査員9人のうち6票を集め、真空ジェシカ（3票）、ちゃんぴおんず（0票）を破りました。ファーストラウンドは${scoreOf.get(RESULT.champion)!.score}点の3位通過でした。`,
  ],
  [
    `M-1グランプリ${YEAR}の決勝はいつだった？`,
    `決勝は${EVENT.final}。敗者復活戦は${EVENT.revival}で、決勝の直前に行われました。`,
  ],
  [
    `M-1グランプリ${YEAR}の決勝進出者は？`,
    `${finalists.map((f) => f.name).join("、")}の9組（発表順）と、敗者復活戦を勝ち上がった${RESULT.revival.name}の計10組です。`,
  ],
  [
    `M-1グランプリ${YEAR}の優勝予想は当たった？`,
    `決勝前の当サイトの試算では${estimates
      .slice(0, 3)
      .map((e) => `${nameOf(e.nodeId)}（${pct(e.prob)}）`)
      .join(
        "、"
      )}が上位でした。優勝した${champion}は試算${forecastRank(RESULT.champion)}位（対抗）、本命の${favorite}は準優勝でした。`,
  ],
  [
    `初めて決勝に進んだのは？`,
    `${finalists
      .filter((f) => f.count === "初")
      .map((f) => f.name)
      .join("、")}の3組です。`,
  ],
  [
    `今年がラストイヤーのコンビは？`,
    `${finalists
      .filter((f) => f.lastYear)
      .map((f) => f.name)
      .join(
        "、"
      )}の3組（2011年結成）。M-1の出場資格は結成15年以内です。真空ジェシカは結成年が資料で分かれます。`,
  ],
  [
    `優勝賞金と司会は？`,
    `優勝賞金は1000万円。決勝の司会は今田耕司・上戸彩、敗者復活戦の司会は陣内智則・渋谷凪咲です。`,
  ],
]

// 各組のカードのうち、この添字の組の前に記事内広告を入れる（4組目の後）
const CARD_AD_AFTER = 4

const CELL: Record<string, string> = {
  決勝: "決",
  準決勝: "準",
  準々決勝: "準々",
  "3回戦": "3",
  "2回戦": "2",
  "1回戦": "1",
}

const TimelineRow = ({ cells }: { cells: Cell[] }) => (
  <ol className={s.timeline} aria-label="M-1の年ごとの最高到達">
    {cells.map((c) => (
      <li
        key={c.year}
        className={s.cell}
        data-stage={c.stage ?? "none"}
        title={`${c.year}年: ${c.stage ? (c.stage === "決勝" ? (c.rank ? `決勝${c.rank}位` : "決勝進出") : `${c.stage}${c.stage.endsWith("回戦") ? "" : "進出"}`) : "記録なし"}`}
      >
        <span className={s.cellYear}>{String(c.year).slice(2)}</span>
        <span className={s.cellValue}>
          {c.stage === "決勝" && c.rank
            ? c.rank === 1
              ? "優"
              : c.rank
            : c.stage
              ? CELL[c.stage]
              : "–"}
        </span>
      </li>
    ))}
  </ol>
)

const Page = () => (
  <article className={`page ${s.lp}`}>
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "Article",
        headline: TITLE,
        description: DESCRIPTION,
        datePublished: PUBLISHED,
        dateModified: MODIFIED,
        image: `${SITE}${PATH}opengraph-image.png`,
        mainEntityOfPage: `${SITE}${PATH}`,
        author: {
          "@type": "Organization",
          name: "芸人データベース",
          url: SITE,
        },
        publisher: {
          "@type": "Organization",
          name: "芸人データベース",
          url: SITE,
        },
        about: {
          "@type": "Event",
          name: `M-1グランプリ${YEAR} 決勝`,
          startDate: "2026-12-20T18:30:00+09:00",
          endDate: "2026-12-20T22:10:00+09:00",
          eventAttendanceMode: "https://schema.org/OnlineEventAttendanceMode",
          location: {
            "@type": "VirtualLocation",
            url: "https://www.m-1gp.com/",
          },
          performer: finalists.map((f) => ({
            "@type": "PerformingGroup",
            name: f.name,
            url: `${SITE}${nodeHref(f.nodeId)}`,
          })),
        },
      }}
    />
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: FAQ.map(([q, a]) => ({
          "@type": "Question",
          name: q,
          acceptedAnswer: { "@type": "Answer", text: a },
        })),
      }}
    />
    <Breadcrumbs
      items={[
        ["トップ", "/"],
        ["賞レース", "/races/"],
        ["M-1グランプリ", "/races/m1/"],
        [`M-1グランプリ${YEAR} 結果・優勝予想`, PATH],
      ]}
    />

    <header className={s.hero}>
      <p className={s.kicker}>
        <span className="sticker" data-tone="red">
          特集
        </span>{" "}
        結果: {champion}が優勝（12月20日決勝）
      </p>
      <h1 className={s.heroTitle}>
        M-1グランプリ{YEAR} 結果と優勝予想
        <br />
        <span className={s.heroSub}>
          決勝進出者9組の優勝確率を、戦績データで丸裸にする
        </span>
      </h1>
      <p className={s.heroLead}>
        史上最多{EVENT.entries.toLocaleString()}
        組の頂点に立つのは誰だ。6年連続決勝でいまだ無冠の真空ジェシカか。あと1票で王者を逃したヤーレンズの最後の挑戦か。NHK新人お笑い大賞を獲って乗り込む豪快キャプテンか。それとも結成わずか4か月のしんみが歴史を塗り替えるのか——。
        9組のM-1予選から決勝までの戦績と、M-1以外の賞レースの実績、歴代王者のデータから、優勝の行方を数字で読み解く。
      </p>
      <dl className={s.facts}>
        <div>
          <dt>エントリー</dt>
          <dd>
            <span className="num">{EVENT.entries.toLocaleString()}</span>組
          </dd>
        </div>
        <div>
          <dt>決勝進出</dt>
          <dd>
            <span className="num">9</span>組＋敗者復活1組
          </dd>
        </div>
        <div>
          <dt>初の決勝</dt>
          <dd>
            <span className="num">
              {finalists.filter((f) => f.count === "初").length}
            </span>
            組
          </dd>
        </div>
        <div>
          <dt>ラストイヤー</dt>
          <dd>
            <span className="num">
              {finalists.filter((f) => f.lastYear).length}
            </span>
            組
          </dd>
        </div>
      </dl>
      <nav aria-label="目次" className={s.toc}>
        <a className="chip" href="#result">
          決勝の結果
        </a>
        <a className="chip" href="#odds">
          優勝確率ランキング
        </a>
        <a className="chip" href="#compare">
          9組の比較
        </a>
        <a className="chip" href="#finalists">
          各組の戦績と考察
        </a>
        <a className="chip" href="#history">
          歴代王者の傾向
        </a>
        <a className="chip" href="#faq">
          放送日時・よくある質問
        </a>
      </nav>
    </header>

    <section id="result" className={s.section}>
      <h2 className={s.h2}>
        M-1グランプリ{YEAR} 決勝の結果：優勝は{champion}
      </h2>
      <p className="lead">
        12月20日の決勝は、ファーストラウンドを3位で通過した{champion}
        が最終決戦で審査員9人のうち6票を集め、第22代王者になりました。準優勝は6年連続決勝の真空ジェシカ（3票）。敗者復活戦を勝ち上がった
        {RESULT.revival.name}
        はファーストラウンドで最高の{scoreOf.get(RESULT.revival.nodeId)!.score}
        点を出し、3位でした。決勝前の当サイトの試算では、{champion}は
        {forecastRank(RESULT.champion)}位（対抗）、本命の{favorite}が1位でした。
      </p>
      <div className={s.tableWrap}>
        <table className={s.table}>
          <caption className="lead">
            1〜3位は最終決戦の票、4位以下はファーストラウンドの得点順。得点は審査員9人の合計
          </caption>
          <thead>
            <tr>
              <th scope="col">順位</th>
              <th scope="col">コンビ</th>
              <th scope="col">出番</th>
              <th scope="col">1本目</th>
              <th scope="col">最終決戦</th>
              <th scope="col">試算</th>
            </tr>
          </thead>
          <tbody>
            {finalRanks.map((r) => {
              const sc = scoreOf.get(r.entrant_id)
              const v = votesOf.get(r.entrant_id)
              const fr = forecastRank(r.entrant_id)
              return (
                <tr key={r.entrant_id}>
                  <td className={s.numCell}>
                    {r.rank === 1 ? "優勝" : `${r.rank}位`}
                  </td>
                  <th scope="row">
                    {fr ? (
                      <a href={`#${r.entrant_id.slice(2)}`}>
                        {label(r.entrant_id)}
                      </a>
                    ) : (
                      <Link href={nodeHref(r.entrant_id)}>
                        {label(r.entrant_id)}
                      </Link>
                    )}
                  </th>
                  <td className={s.numCell}>{sc ? sc.order : "–"}</td>
                  <td className={s.numCell}>{sc ? `${sc.score}点` : "–"}</td>
                  <td className={s.numCell}>
                    {v === undefined ? "" : `${v}票`}
                  </td>
                  <td className={s.numCell}>{fr ? `${fr}位` : "敗者復活"}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <p className="lead">
        以下は決勝前（決勝進出者の発表時点）に書いた予想と戦績の考察です。
      </p>
    </section>

    <section id="odds" className={s.section}>
      <h2 className={s.h2}>【結論】M-1 2026 優勝確率ランキング</h2>
      <p className="lead">
        M-1の決勝・予選の戦績、他の賞レースの実績、今年の勢いを点数にして確率に直した当サイト独自の試算です（
        <a href="#method">方法</a>
        ）。審査の結果を予想・保証するものではありません。
      </p>
      <ol className={s.bars}>
        {estimates.map((e, i) => (
          <li key={e.nodeId} className={s.barRow}>
            <span className={s.barRank}>{i + 1}</span>
            <a className={s.barName} href={`#${e.nodeId.slice(2)}`}>
              {label(e.nodeId)}
            </a>
            <span className={s.barTrack}>
              <span
                className={s.bar}
                data-top={i < 3 || undefined}
                style={{ width: `${(e.prob / maxProb) * 100}%` }}
                title={Object.entries(WEIGHTS)
                  .map(
                    ([k]) =>
                      `${FACTOR_LABELS[k as keyof typeof WEIGHTS]} ${Math.round(e.norm[k as keyof typeof WEIGHTS] * 100)}点`
                  )
                  .join(" / ")}
              />
            </span>
            <span className={s.barValue}>{pct(e.prob)}</span>
          </li>
        ))}
        <li className={s.barRow}>
          <span className={s.barRank}>–</span>
          <span className={s.barName}>敗者復活の1組</span>
          <span className={s.barTrack}>
            <span
              className={s.bar}
              data-muted
              style={{ width: `${(REVIVAL_SHARE / maxProb) * 100}%` }}
            />
          </span>
          <span className={s.barValue}>{pct(REVIVAL_SHARE)}</span>
        </li>
      </ol>
      <div className={s.callouts}>
        <div className="card">
          <h3 className={s.h3}>◎ 本命: {favorite}</h3>
          <p>
            決勝実績・予選の安定度ともに9組でトップ。ただし死角もある。5回以上決勝に進んで優勝できたのは、M-1の歴史で笑い飯ただ1組。「常連は勝てない」ジンクスを破れるか。
          </p>
        </div>
        <div className="card">
          <h3 className={s.h3}>○ 対抗: {rival}</h3>
          <p>
            2025年に上方漫才大賞新人賞、2026年にNHK新人お笑い大賞。この1年の勢いは9組で随一。2回目の決勝で頂点に駆け上がるパターンは、錦鯉・ウエストランド・令和ロマンと近年の王道だ。
          </p>
        </div>
        <div className="card">
          <h3 className={s.h3}>▲ 大穴: 初決勝の3組</h3>
          <p>
            数字は低いが侮れない。2015年以降の王者{history.years}組のうち
            {history.groups.first.wins}
            組は初めての決勝でいきなり優勝している。空前メテオ・しんみ・アインシュタインが番狂わせを起こしても、まったく不思議はない。
          </p>
        </div>
      </div>
    </section>

    <InArticleAd />

    <section id="compare" className={s.section}>
      <h2 className={s.h2}>
        決勝進出者9組の基本データ（事務所・結成年・ラストイヤー）
      </h2>
      <div className={s.tableWrap}>
        <table className={s.table}>
          <caption className="lead">
            決勝進出者の発表（2026年12月3日）時点。並びは発表順
          </caption>
          <thead>
            <tr>
              <th scope="col">コンビ</th>
              <th scope="col">事務所</th>
              <th scope="col">結成</th>
              <th scope="col">決勝</th>
              <th scope="col">過去最高</th>
              <th scope="col">ラストイヤー</th>
              <th scope="col">試算</th>
            </tr>
          </thead>
          <tbody>
            {finalists.map((f) => {
              const best = bestRank(f.nodeId)
              return (
                <tr key={f.nodeId}>
                  <th scope="row">
                    <a href={`#${f.nodeId.slice(2)}`}>{f.name}</a>
                  </th>
                  <td>{f.agency}</td>
                  <td>{f.formed.replace(/（.*）/, "*")}</td>
                  <td>{f.count}</td>
                  <td>{Number.isFinite(best) ? `${best}位` : "–"}</td>
                  <td>{f.lastYear ? "◯" : f.lastYear === null ? "*" : ""}</td>
                  <td className={s.numCell}>
                    {pct(estimateOf.get(f.nodeId)!.prob)}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <p className="lead">
        *
        真空ジェシカの結成は2011年とする資料と2012年とする資料があり、2026年がラストイヤーかどうかは資料で分かれます。M-1の出場資格は結成15年以内（2026年大会は2011年1月1日以降の結成）。
      </p>
    </section>

    <InArticleAd />

    <section id="finalists" className={s.section}>
      <h2 className={s.h2}>決勝進出者9組の戦績と優勝予想</h2>
      <p className="lead">
        年表はM-1での各年の最高到達。数字は決勝の順位、「準」は準決勝、「準々」は準々決勝、「3」「2」「1」は予選の回戦、「–」は記録なし（不参加を含む）。
      </p>
      <div className={s.cards}>
        {finalists.map((f, i) => {
          const e = estimateOf.get(f.nodeId)!
          const photo = groupById.get(f.nodeId.slice(2))?.photo_url
          return (
            <Fragment key={f.nodeId}>
              {/* カードの途中（2列表示で行の切れ目になる4組目の後）に記事内広告を挟む */}
              {i === CARD_AD_AFTER && (
                <div className={s.cardAd}>
                  <InArticleAd />
                </div>
              )}
              <section id={f.nodeId.slice(2)} className={`card ${s.finalist}`}>
                <div className={s.finalistHead}>
                  <Photo src={photo} size={72} />
                  <div>
                    <h3 className={s.finalistName}>
                      <Link href={nodeHref(f.nodeId)}>{f.name}</Link>
                    </h3>
                    <p className={s.catch}>{f.catchCopy}</p>
                    <p className={s.meta}>
                      <span className="sticker" data-tone="plain">
                        {f.count === "初" ? "初決勝" : f.count}
                      </span>{" "}
                      {f.lastYear && (
                        <span className="sticker" data-tone="red">
                          ラストイヤー
                        </span>
                      )}{" "}
                      {f.agency}・{f.formed}結成
                    </p>
                  </div>
                  <p className={s.prob}>
                    <small>優勝確率</small>
                    <span className="num">{pct(e.prob)}</span>
                  </p>
                </div>
                <TimelineRow cells={timeline(rs, f.nodeId, YEARS)} />
                <div className={s.finalistBody}>
                  <div>
                    <h4 className={s.h4}>M-1以外の賞レース</h4>
                    {f.awards.length > 0 ? (
                      <ul className={s.awards}>
                        {f.awards.map((a) => (
                          <li key={`${a.year}${a.race}`}>
                            <span className={s.awardYear}>{a.year}</span>
                            {a.race} <strong>{a.label}</strong>
                            {a.prev && <small>（{a.prev}として）</small>}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="lead">
                        主な賞レース（NHK・ABC・ytv・上方漫才大賞・キングオブコントなど）での決勝の記録はなし。M-1一本で実績を積み上げてきた。
                      </p>
                    )}
                  </div>
                  <div>
                    <h4 className={s.h4}>試算の内訳</h4>
                    <ul className={s.factors}>
                      {(Object.keys(WEIGHTS) as (keyof typeof WEIGHTS)[]).map(
                        (k) => (
                          <li key={k}>
                            <span>{FACTOR_LABELS[k]}</span>
                            <span className={s.factorTrack}>
                              <span
                                className={s.factorBar}
                                style={{ width: `${e.norm[k] * 100}%` }}
                              />
                            </span>
                            <span className={s.factorValue}>
                              {Math.round(e.norm[k] * 100)}
                            </span>
                          </li>
                        )
                      )}
                    </ul>
                  </div>
                </div>
                <p className={s.take}>
                  <strong>考察</strong> {f.take}
                </p>
              </section>
            </Fragment>
          )
        })}
      </div>
    </section>

    <section id="history" className={s.section}>
      <h2 className={s.h2}>歴代王者のデータで読む「勝つコンビ」の条件</h2>
      <div className={s.tiles}>
        {Object.values(history.groups).map((g) => (
          <div key={g.label} className={`card ${s.tile}`}>
            <p className={s.tileLabel}>{g.label}の組の優勝率</p>
            <p>
              <span className={`num ${s.tileNum}`}>
                {pct(g.wins / g.total)}
              </span>
            </p>
            <p className="lead">
              {g.total}組中{g.wins}組（2015〜2025年）
            </p>
          </div>
        ))}
      </div>
      <p>
        2015年以降の決勝では、初めて決勝に進んだ組と経験のある組の優勝率はほぼ同じ。過去に3位以内に入った組でも優勝率は大きく上がらない。M-1は「実績のある組が順当に勝つ大会」ではなく、当日の1本目・2本目の出来で決まる大会だと分かる。試算で上位と下位の差を数倍にとどめているのはそのため。
      </p>
      <div className={s.tableWrap}>
        <table className={s.table}>
          <caption className="lead">
            歴代王者と、優勝した年までの決勝進出回数・結成からの年数
          </caption>
          <thead>
            <tr>
              <th scope="col">年</th>
              <th scope="col">王者</th>
              <th scope="col">それまでの決勝</th>
              <th scope="col">結成から</th>
            </tr>
          </thead>
          <tbody>
            {champs.toReversed().map((c) => (
              <tr key={c.year}>
                <td>{c.year}</td>
                <th scope="row">
                  <Link href={nodeHref(c.nodeId)}>{label(c.nodeId)}</Link>
                </th>
                <td>{c.priorFinals ? `${c.priorFinals}回` : "初決勝"}</td>
                <td>
                  {c.yearsSinceFormed === null
                    ? "–"
                    : `${c.yearsSinceFormed}年`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className={s.points}>
        <li>
          結成からの年数がいちばん短い王者は
          {(() => {
            const min = Math.min(...champs.map((c) => c.yearsSinceFormed ?? 99))
            return `${champs
              .filter((c) => c.yearsSinceFormed === min)
              .map((c) => `${label(c.nodeId)}（${c.year}年）`)
              .join("・")}の${min}年`
          })()}
          。結成4年のジョックロック、結成1年目のしんみが勝てば最速の記録に並ぶ・塗り替える。
        </li>
        <li>
          敗者復活から優勝したのは2007年のサンドウィッチマンだけ。試算では敗者復活の1組に
          {pct(REVIVAL_SHARE)}を割り当てた。
        </li>
        <li>
          2回目の決勝で優勝した組は
          {champs.filter((c) => c.priorFinals === 1).length}
          組。今年は豪快キャプテン・ジョックロック・ダンビラムーチョが2回目の決勝。
        </li>
      </ul>
    </section>

    <InArticleAd />

    <section id="method" className={s.section}>
      <h2 className={s.h2}>試算の方法</h2>
      <ol className={s.points}>
        <li>
          <strong>M-1決勝の実績（{WEIGHTS.finals * 100}%）</strong>:
          過去の決勝の順位を点にし（1位=1.0〜10位=0.1）、1年さかのぼるごとに0.8倍して合計。
        </li>
        <li>
          <strong>M-1予選の安定度（{WEIGHTS.semis * 100}%）</strong>:
          2021〜2025年の5大会で準決勝以上に進んだ回数。
        </li>
        <li>
          <strong>他の賞レースの実績（{WEIGHTS.awards * 100}%）</strong>:
          NHK新人お笑い大賞・NHK上方漫才コンテスト・ytv漫才新人賞・上方漫才大賞・キングオブコントなどの優勝（大賞・新人賞・奨励賞を含む）を3点、準優勝を2点、決勝・本選進出を1点。メンバーの前のコンビでの記録は半分。
        </li>
        <li>
          <strong>今年の勢い（{WEIGHTS.momentum * 100}%）</strong>:
          上の賞レースのうち{YEAR}年の分。
        </li>
        <li>
          4つの要素をそれぞれ9組の最高を100として重み付きで足し、指数をとって比べる。合計が
          {pct(1 - REVIVAL_SHARE)}（残りは敗者復活の1組）になるよう割り振った。
        </li>
      </ol>
      <p className="lead">
        M-1の予選の記録は当サイトの登録データ（公式サイトの予選結果・Wikipedia）、他の賞レースは各コンビのWikipediaの記事と報道から。ネタの内容・審査員との相性・出順（笑神籤）は数字にできないため含めていません。
      </p>
    </section>

    <section id="faq" className={s.section}>
      <h2 className={s.h2}>
        M-1 2026 放送日時・敗者復活戦・賞金（よくある質問）
      </h2>
      <dl className={s.faq}>
        {FAQ.map(([q, a]) => (
          <div key={q}>
            <dt>{q}</dt>
            <dd>{a}</dd>
          </div>
        ))}
      </dl>
    </section>

    <section className={s.section}>
      <h2 className={s.h2}>関連ページ</h2>
      <ul className={s.toc}>
        <li>
          <Link className="chip" href={`/m1/${YEAR}/`}>
            M-1グランプリ{YEAR} 予選の結果
          </Link>
        </li>
        <li>
          <Link className="chip" href="/races/m1/">
            M-1グランプリ 歴代決勝
          </Link>
        </li>
        <li>
          <Link className="chip" href="/ranking/">
            賞レースランキング
          </Link>
        </li>
      </ul>
      <h3 className={s.h3}>出典</h3>
      <ul className={s.sources}>
        {SOURCES.map(([t, u]) => (
          <li key={u}>
            <a href={u} rel="noopener noreferrer" target="_blank">
              {t}
            </a>
          </li>
        ))}
      </ul>
      <p className="lead">
        日程: 準決勝 {EVENT.semifinal} / 敗者復活戦 {EVENT.revival} / 決勝{" "}
        {EVENT.final}
      </p>
    </section>
  </article>
)

export default Page
