import Link from "next/link"
import { FC } from "react"
import { SearchBox } from "@/components/search-box"
import { WeeklyPick, type Pick } from "@/components/weekly-pick"
import { db as manual } from "@/data/db"
import { db, edgeIndex, graph, personById } from "@/lib/db"
import {
  EDGE_KINDS,
  graphHref,
  linksOf,
  nodeHref,
  raceId,
  type GEdge,
} from "@/lib/graph"
import { InArticleAd } from "@/components/in-article-ad"
import { JsonLd } from "@/components/json-ld"
import { cardCss, FeatureCard } from "@/app/tokushu/cards"
import { catalog } from "@/app/tokushu/catalog"
import { Directory } from "@/app/directory"
import { Now } from "@/components/now"
import { TOKUSHU_HREF } from "@/lib/nav"

// トップの特集はすべて登録データから組み立てる。該当データがなければ節ごと出さない

const name = (nodeId: string) => graph.nodes.get(nodeId)?.label ?? nodeId

// 特集: 先頭2本を大きく、続く6本を写真つきで、残りは見出しだけで紹介する
const leads = catalog.slice(0, 2)
const cards = catalog.slice(2, 8)
const others = catalog.slice(8)

// ヒーローの相関図: 同期・賞レース以外の関係がいちばん多い人物を中心に据える
// （導出される同期・賞レースを含めると大会名ばかりの図になる）
const heroLinks = (id: string) =>
  linksOf(edgeIndex, id).filter(
    (l) => !["doki", "competition", "tv"].includes(l.edge.kind)
  )
const heroId = manual.people
  .map((p) => `p:${p.id}`)
  .toSorted((a, b) => heroLinks(b).length - heroLinks(a).length)[0]
const hero = heroLinks(heroId).slice(0, 8)

// 関係性発見: 説明文つきで登録された関係
const picks: Pick[] = db.relationships.map((r) => ({
  title: `${personById.get(r.source_person_id)?.name} × ${personById.get(r.target_person_id)?.name}`,
  kind: EDGE_KINDS[r.relationship_type].label,
  description: r.description,
  unverified: !r.last_verified_at,
  href: graphHref(`p:${r.source_person_id}`, `&sel=p:${r.target_person_id}`),
  detail: nodeHref(`p:${r.source_person_id}`),
}))

// 師弟系譜: 師匠→弟子をたどれるいちばん長い連なり
const pupils = Map.groupBy(
  db.relationships.filter((r) => r.relationship_type === "master"),
  (r) => r.source_person_id
)
const longest = (id: string, seen = new Set<string>()): string[] => {
  seen.add(id)
  const next = (pupils.get(id) ?? [])
    .filter((r) => !seen.has(r.target_person_id))
    .map((r) => longest(r.target_person_id, new Set(seen)))
    .toSorted((a, b) => b.length - a.length)[0]
  return [id, ...(next ?? [])]
}
const lineage = [...pupils.keys()]
  .map((id) => longest(id))
  .toSorted((a, b) => b.length - a.length)[0]
// 賞レース: 決勝の顔ぶれを新しい大会から
const races = [
  ...Map.groupBy(
    db.competitionResults.filter((r) => r.stage === "決勝"),
    (r) => `${r.competition_name} ${r.year}`
  ),
]
  .map(([title, rs]) => ({
    title,
    name: rs[0].competition_name,
    year: rs[0].year,
    rs: rs.toSorted((a, b) => (a.rank ?? 99) - (b.rank ?? 99)),
  }))
  // 大会ごとの最新回を新しい順に
  .toSorted((a, b) => b.year - a.year)
  .filter((r, i, all) => all.findIndex((x) => x.name === r.name) === i)
  .slice(0, 3)

const counts = [
  { label: "芸人", value: db.people.length, unit: "人" },
  { label: "コンビ・グループ", value: db.groups.length, unit: "組" },
  { label: "師弟・共演などの関係", value: db.relationships.length, unit: "件" },
  {
    label: "グラフ上のつながり",
    value: graph.edges.length,
    unit: "本",
  },
  { label: "賞レース結果", value: db.competitionResults.length, unit: "件" },
]

const css = `
.top { max-width: 1120px; margin: 0 auto; display: grid; gap: 4rem; padding: 1rem 0 2rem; }
.hero { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 400px); gap: 2.5rem; align-items: center; }
.hero-copy { display: grid; gap: 1.2rem; }
.hero h1 { font-size: clamp(2rem, 4.8vw, 3.3rem); line-height: 1.2; letter-spacing: 0; }
.hero h1 em { font-family: inherit; font-style: normal; color: var(--pop-text); white-space: nowrap; }
.hero-lead { color: var(--muted); font-size: .95rem; max-width: 34em; }
.more { font-size: .85rem; margin-left: auto; }
.stage { position: relative; aspect-ratio: 1; border-radius: 50%; background: radial-gradient(circle, #fff 0 40%, var(--paper) 72%); border: 1px solid var(--line); box-shadow: 0 0 0 10px var(--surface), 0 0 0 11px var(--line); overflow: hidden; display: block; text-decoration: none; margin: 12px; }
.stage:hover { box-shadow: 0 0 0 10px var(--surface), 0 0 0 12px var(--pop); }
.stage svg { width: 100%; height: 100%; display: block; }
.stage-cap { position: absolute; left: 50%; bottom: 7%; transform: translateX(-50%); }
.sec { display: grid; gap: 1.1rem; }
.sec-head { display: flex; align-items: baseline; flex-wrap: wrap; gap: .3rem 1rem; }
.sec-head h2 { font-size: clamp(1.4rem, 3.4vw, 2rem); }
.sec-head p { color: var(--muted); font-size: .85rem; }
.weekly { display: grid; gap: .8rem; padding: 1.75rem 2rem; background: var(--surface); border: 1px solid var(--line); border-left: 6px solid var(--accent); border-radius: var(--radius); }
.weekly-title { font-family: var(--display); font-weight: 400; font-size: clamp(1.4rem, 4vw, 2.2rem); line-height: 1.3; }
.weekly-desc { font-size: .95rem; max-width: 46em; }
.lineage { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem; }
.lineage a { text-decoration: none; display: grid; justify-items: center; min-width: 7rem; padding: .7rem 1.1rem; border: 1px solid var(--line); background: var(--surface); border-radius: var(--radius); }
.lineage a:hover { border-color: var(--pop-text); }
.lineage a:first-child { background: var(--accent); border-color: var(--accent); color: #fff; }
.lineage small { font-size: .7rem; font-weight: 800; color: inherit; opacity: .85; }
.lineage b { font-size: 1.15rem; }
.arrow { font-family: var(--display); font-size: 1.4rem; color: var(--accent); }
.others { list-style: none; padding: 0; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 2rem; }
.others a { display: block; padding: .7rem 0; border-bottom: 1px solid var(--line); text-decoration: none; font-size: .95rem; }
.others a:hover { color: var(--accent-text); border-color: var(--accent); }
.races { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 1rem; }
.race { border: 1px solid var(--line); background: var(--surface); border-radius: var(--radius); overflow: hidden; }
.race h3 { font-size: 1.05rem; padding: .6rem 1rem; background: var(--surface-2); color: var(--pop-text); display: flex; justify-content: space-between; }
.race ol { list-style: none; padding: .5rem 1rem .9rem; }
.race li { display: flex; align-items: baseline; gap: .7rem; padding: .25rem 0; }
.race .num { font-size: 1.5rem; min-width: 2.2rem; text-align: right; color: var(--muted); }
.race li:first-child .num { color: var(--pop-text); }
.race a { text-decoration: none; }
.race h3 a { color: inherit; }
.counts { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: .75rem; }
.counts div { background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); padding: 1rem 1.1rem; display: grid; gap: .3rem; }
.counts .num { font-size: clamp(1.8rem, 4.5vw, 2.6rem); color: var(--pop-text); }
.note { font-size: .8rem; color: var(--muted); }
@media (max-width: 860px) {
  .top { gap: 3rem; }
  .hero { grid-template-columns: 1fr; }
  .stage { max-width: 320px; width: calc(100% - 24px); margin: 12px auto; }
}
@media (max-width: 600px) {
  /* 狭い画面では案内を早く見せる。相関図へは「目的から探す」から行ける */
  .stage { display: none; }
  .lineage { flex-direction: column; align-items: stretch; }
  .lineage .arrow { align-self: center; transform: rotate(90deg); line-height: 1; }
  .others { grid-template-columns: 1fr; }
  .weekly { padding: 1.25rem; }
}
`

// ヒーローの相関図。中心から放射状に関係のある芸人を並べた静的SVG
const HeroGraph: FC = () => {
  const c = 200
  const r = 135
  const nodes = hero.map((l, i) => {
    const a = (i / hero.length) * Math.PI * 2 - Math.PI / 2
    return { ...l, x: c + r * Math.cos(a), y: c + r * Math.sin(a) }
  })
  const line = (e: GEdge) => EDGE_KINDS[e.kind]
  return (
    <Link
      href={nodeHref(heroId)}
      className="stage"
      aria-label={`${name(heroId)}の関係を見る`}
    >
      <svg viewBox="0 0 400 400" role="img" aria-hidden="true">
        {nodes.map((n) => (
          <line
            key={n.edge.id}
            x1={c}
            y1={c}
            x2={n.x}
            y2={n.y}
            stroke={line(n.edge).color}
            strokeWidth={line(n.edge).width + 1}
            strokeDasharray={line(n.edge).dash?.join(" ")}
          />
        ))}
        {nodes.map((n) => {
          const w = Math.max(n.label.length, name(n.other).length) * 13 + 24
          return (
            <g key={n.other} transform={`translate(${n.x} ${n.y})`}>
              <rect
                x={-w / 2}
                y={-20}
                width={w}
                height={40}
                rx={n.other.startsWith("g:") ? 8 : 20}
                fill={n.other.startsWith("g:") ? "#ffd54a" : "#fff"}
                stroke="#1f1d1a"
                strokeWidth={2.5}
              />
              <text
                y={-4}
                textAnchor="middle"
                fontSize="9"
                fontWeight="800"
                fill={
                  line(n.edge).color === "#1f1d1a"
                    ? "#5f5a52"
                    : line(n.edge).color
                }
              >
                {n.label}
              </text>
              <text
                y={12}
                textAnchor="middle"
                fontSize="13"
                fontWeight="800"
                fill="#1f1d1a"
              >
                {name(n.other)}
              </text>
            </g>
          )
        })}
        <circle
          cx={c}
          cy={c}
          r={52}
          fill="#f5142e"
          stroke="#1f1d1a"
          strokeWidth={4}
        />
        <text
          x={c}
          y={c + 6}
          textAnchor="middle"
          fontSize="17"
          fontWeight="800"
          fill="#fff"
        >
          {name(heroId)}
        </text>
      </svg>
      <span className="sticker stage-cap" data-tone="plain">
        タップして関係を見る
      </span>
    </Link>
  )
}

const SecHead: FC<{
  title: string
  lead?: string
  more?: [string, string]
}> = ({ title, lead, more }) => (
  <div className="sec-head">
    <h2>{title}</h2>
    {lead && <p>{lead}</p>}
    {more && (
      <Link className="more" href={more[1]}>
        {more[0]} →
      </Link>
    )}
  </div>
)

export const metadata = { alternates: { canonical: "/" } }

const Page: FC = () => (
  <div className="top">
    <style>{css}</style>
    {/* 検索結果のサイト名表示用 */}
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: "芸人データベース",
        url: "https://geinin.reload.co.jp/",
        inLanguage: "ja",
        potentialAction: {
          "@type": "SearchAction",
          target: "https://geinin.reload.co.jp/search/?q={search_term_string}",
          "query-input": "required name=search_term_string",
        },
      }}
    />

    <section className="hero">
      <div className="hero-copy">
        <h1>
          その芸人、
          <br />
          あの芸人と
          <br />
          <em>どうつながってる？</em>
        </h1>
        <p className="hero-lead">
          師匠と弟子、養成所の同期、コンビの結成と解散、賞レースで競ったライバル。芸人から芸人へ、お笑い界のつながりをたどって探索できます。
        </p>
        <SearchBox />
      </div>
      {hero.length > 0 && <HeroGraph />}
    </section>

    <section className="sec">
      <SecHead title="目的から探す" />
      <Directory />
    </section>

    <InArticleAd />

    <section className="sec">
      <style>{cardCss}</style>
      <SecHead
        title="特集記事"
        more={[`特集${catalog.length}本の一覧`, TOKUSHU_HREF]}
      />
      <ul className="fc-leads">
        {leads.map((c) => (
          <li key={c.href}>
            <FeatureCard item={c} lead />
          </li>
        ))}
      </ul>
      <ul className="fc-grid">
        {cards.map((c) => (
          <li key={c.href}>
            <FeatureCard item={c} />
          </li>
        ))}
      </ul>
      <ul className="others">
        {others.map((c) => (
          <li key={c.href}>
            <Link href={c.href}>{c.title}</Link>
          </li>
        ))}
      </ul>
    </section>

    <Now />

    {picks.length > 0 && (
      <section className="sec">
        <SecHead
          title="今週の関係性発見"
          lead="登録された関係から毎週ひとつ紹介"
        />
        <WeeklyPick picks={picks} />
      </section>
    )}

    <InArticleAd />

    {lineage && lineage.length > 1 && (
      <section className="sec" id="lineage">
        <SecHead
          title="芸人の系譜をたどる"
          lead={`師匠から弟子へ、${lineage.length}代にわたるつながり`}
          more={["師弟関係の一覧", "/shitei/"]}
        />
        <div className="lineage">
          {lineage.map((id, i) => (
            <span key={id} style={{ display: "contents" }}>
              {i > 0 && (
                <span className="arrow" aria-label="から弟子へ">
                  →
                </span>
              )}
              <Link href={nodeHref(`p:${id}`)}>
                <small>{i === 0 ? "師匠" : `${i}代目の弟子`}</small>
                <b>{personById.get(id)?.name}</b>
              </Link>
            </span>
          ))}
        </div>
      </section>
    )}

    {races.length > 0 && (
      <section className="sec">
        <SecHead
          title="賞レースから見るライバル関係"
          lead="同じ年の決勝を戦った芸人同士"
          more={["賞レース一覧", "/races/"]}
        />
        <div className="races">
          {races.map((race) => (
            <article className="race" key={race.title}>
              <h3>
                <Link href={nodeHref(raceId(race.name, race.year))}>
                  {race.name}
                </Link>
                <span>{race.year}</span>
              </h3>
              <ol>
                {race.rs.map((r) => (
                  <li key={r.id}>
                    <span className="num">{r.rank ?? "-"}</span>
                    <Link href={nodeHref(r.entrant_id)}>
                      {graph.nodes.get(r.entrant_id)?.label}
                    </Link>
                    {r.rank === 1 && (
                      <span className="sticker" data-tone="red">
                        優勝
                      </span>
                    )}
                  </li>
                ))}
              </ol>
            </article>
          ))}
        </div>
      </section>
    )}

    <InArticleAd />

    <section className="sec">
      <SecHead title="登録データ" />
      <div className="counts">
        {counts.map((c) => (
          <div key={c.label}>
            <span
              style={{
                fontSize: ".8rem",
                fontWeight: 800,
                color: "var(--muted)",
              }}
            >
              {c.label}
            </span>
            <span>
              <span className="num">{c.value.toLocaleString()}</span> {c.unit}
            </span>
          </div>
        ))}
      </div>
      <p className="note">
        掲載情報は公開情報の要約です。出典を照合できていない項目には「出典未照合」と表示しています。
      </p>
      <p>
        <Link className="chip" href="/list/">
          五十音の一覧で見る →
        </Link>
      </p>
    </section>
  </div>
)

export default Page
