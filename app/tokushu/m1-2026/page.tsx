import Link from "next/link"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { InArticleAd } from "@/components/in-article-ad"
import { JsonLd } from "@/components/json-ld"
import { Photo } from "@/components/photo"
import { db, graph, groupById } from "@/lib/db"
import { nodeHref } from "@/lib/graph"
import { EVENT, finalists, SOURCES } from "./data"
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

const TITLE = `M-1グランプリ${YEAR} 決勝進出9組の戦績と優勝確率を考察`
const DESCRIPTION = `M-1グランプリ${YEAR}の決勝に進んだ真空ジェシカ・ヤーレンズ・豪快キャプテン・ミキ・アインシュタインら9組の、M-1予選から決勝までの戦績と他の賞レースの実績を比較。歴代王者のデータをもとに優勝確率を試算します`
const PATH = `/tokushu/m1-${YEAR}/`

export const metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: PATH },
  openGraph: { title: TITLE, description: DESCRIPTION, type: "article" },
}

const rs = db.competitionResults
const YEARS = Array.from({ length: YEAR - 2015 + 1 }, (_, i) => 2015 + i)
const formedYear = (nodeId: string) =>
  Number(
    String(groupById.get(nodeId.slice(2))?.formation_date ?? "").slice(0, 4)
  ) || null
const label = (nodeId: string) => graph.nodes.get(nodeId)?.label ?? nodeId
const pct = (p: number) => `${(p * 100).toFixed(1)}%`

const estimates = estimate(rs, finalists)
const estimateOf = new Map(estimates.map((e) => [e.nodeId, e]))
const maxProb = Math.max(...estimates.map((e) => e.prob), REVIVAL_SHARE)
const champs = champions(rs, formedYear)
const history = historyStats(rs)
const bestRank = (nodeId: string) =>
  Math.min(
    ...rs
      .filter(
        (r) =>
          r.competition_name === "M-1グランプリ" &&
          r.stage === "決勝" &&
          r.entrant_id === nodeId &&
          r.rank
      )
      .map((r) => r.rank!)
  )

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
        datePublished: "2026-12-04",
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
          })),
        },
      }}
    />
    <Breadcrumbs
      items={[
        ["トップ", "/"],
        ["賞レース", "/races/"],
        ["M-1グランプリ", "/races/m1/"],
        [`M-1グランプリ${YEAR} 優勝予想・戦績考察`, PATH],
      ]}
    />

    <header className={s.hero}>
      <p className={s.kicker}>
        <span className="sticker" data-tone="red">
          特集
        </span>{" "}
        決勝 12月20日（日）
      </p>
      <h1 className={s.heroTitle}>
        M-1グランプリ{YEAR}
        <br />
        <span className={s.heroSub}>決勝9組の戦績と、優勝確率を考察する</span>
      </h1>
      <p className={s.heroLead}>
        史上最多{EVENT.entries.toLocaleString()}
        組の頂点へ。6年連続の真空ジェシカ、ラストイヤーのヤーレンズ、今年のNHK新人お笑い大賞を制した豪快キャプテン、結成4か月のしんみ——。
        決勝に進んだ9組の予選から決勝までの戦績と、M-1以外の賞レースの実績を並べ、歴代王者のデータから優勝の行方を読み解きます。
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
        <a className="chip" href="#odds">
          優勝確率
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
        <a className="chip" href="#method">
          試算の方法
        </a>
      </nav>
    </header>

    <section id="odds" className={s.section}>
      <h2 className={s.h2}>優勝確率の試算</h2>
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
          <h3 className={s.h3}>本命: {label(estimates[0].nodeId)}</h3>
          <p>
            決勝の実績と予選の安定度は9組で最高。ただし決勝の常連が勝ち切れないのもM-1の歴史で、5回以上決勝に進んで優勝したのは笑い飯だけ。
          </p>
        </div>
        <div className="card">
          <h3 className={s.h3}>対抗: {label(estimates[1].nodeId)}</h3>
          <p>
            2025年の上方漫才大賞新人賞、2026年のNHK新人お笑い大賞と、この1年の勢いは随一。2年目の決勝で一気に頂点を狙う。
          </p>
        </div>
        <div className="card">
          <h3 className={s.h3}>穴: 初決勝の3組</h3>
          <p>
            2015年以降の王者{history.years}組のうち
            {history.groups.first.wins}
            組が初めての決勝で優勝。空前メテオ・しんみ・アインシュタインの試算は低めでも、歴史的には「初決勝」は不利ではない。
          </p>
        </div>
      </div>
    </section>

    <section id="compare" className={s.section}>
      <h2 className={s.h2}>9組の基本データ</h2>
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
      <h2 className={s.h2}>9組の戦績と考察</h2>
      <p className="lead">
        年表はM-1での各年の最高到達。数字は決勝の順位、「準」は準決勝、「準々」は準々決勝、「3」「2」「1」は予選の回戦、「–」は記録なし（不参加を含む）。
      </p>
      <div className={s.cards}>
        {finalists.map((f) => {
          const e = estimateOf.get(f.nodeId)!
          const photo = groupById.get(f.nodeId.slice(2))?.photo_url
          return (
            <section
              key={f.nodeId}
              id={f.nodeId.slice(2)}
              className={`card ${s.finalist}`}
            >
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
          )
        })}
      </div>
    </section>

    <section id="history" className={s.section}>
      <h2 className={s.h2}>歴代王者のデータから見る傾向</h2>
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
