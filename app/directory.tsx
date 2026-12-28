import Link from "next/link"
import { FC } from "react"
import { years as ageYears } from "@/app/age/shared"
import {
  dayHref,
  dayLabel,
  total as birthdayTotal,
  upcoming,
} from "@/app/birthday/shared"
import { years as dokiYears } from "@/app/doki/shared"
import { prefectures } from "@/app/from/shared"
import { ROWS } from "@/app/list/shared"
import { races } from "@/app/races/shared"
import { rankings } from "@/app/ranking/shared"
import { topicHref, topics, total as shumiTotal } from "@/app/shumi/model"
import { db, edgeIndex, graph, programIds, venues } from "@/lib/db"
import { db as manual } from "@/data/db"
import { graphHref, nodeHref } from "@/lib/graph"
import { NAV, type NavHref } from "@/lib/nav"

// トップの「目的から探す」。ヘッダーの各ページを、登録数と中身への近道つきで案内する

type Guide = { count?: [number, string]; links: [string, string][] }

const top = <T,>(xs: readonly T[], size: (x: T) => number, n = 3) =>
  xs.toSorted((a, b) => size(b) - size(a)).slice(0, n)

const masters = db.relationships.filter((r) => r.relationship_type === "master")
const pupils = Map.groupBy(masters, (r) => r.source_person_id)
// 近道には、手入力データにある知られた師匠を出す
const manualIds = new Set(manual.people.map((p) => p.id))
const famous = top(
  [...pupils].filter(([id]) => manualIds.has(id)),
  ([, rs]) => rs.length
)
const agencySize = new Map<string, number>()
for (const { agency_id: id } of [...db.people, ...db.groups])
  if (id) agencySize.set(id, (agencySize.get(id) ?? 0) + 1)

const label = (id: string) => graph.nodes.get(id)?.label ?? id

const guides: Record<NavHref, Guide> = {
  "/list/": {
    count: [db.people.length + db.groups.length, "件"],
    links: [
      ...ROWS.slice(0, 5).map((r): [string, string] => [
        r.label,
        `/list/${r.slug}/`,
      ]),
      ["トリオ", "/trio/"],
    ],
  },
  "/doki/": {
    count: [dokiYears.length, "年分"],
    links: [
      ...top(dokiYears, ([, ps]) => ps.length, 2).map(
        ([y]): [string, string] => [`${y}年デビュー`, `/doki/${y}/`]
      ),
      ["NSCの期別", "/nsc/"],
      ["芸歴別", "/geireki/"],
    ],
  },
  "/age/": {
    count: [ageYears.reduce((n, [, ps]) => n + ps.length, 0), "人"],
    links: top(ageYears, ([, ps]) => ps.length)
      .toSorted(([a], [b]) => a - b)
      .map(([y]) => [`${y}年生まれ`, `/age/${y}/`]),
  },
  "/birthday/": {
    count: [birthdayTotal, "人"],
    links: upcoming(3).map((d) => [dayLabel(d.day), dayHref(d.day)]),
  },
  "/shumi/": {
    count: [shumiTotal, "人"],
    links: [
      ...top(topics, (t) => t.members.length).map((t): [string, string] => [
        t.label,
        topicHref(t.slug),
      ]),
      ["芸の種類別", "/gei/"],
      ["血液型別", "/blood/"],
    ],
  },
  "/from/": {
    count: [prefectures.reduce((n, p) => n + p.people.length, 0), "人"],
    links: top(prefectures, (p) => p.people.length).map((p) => [
      p.name,
      `/from/${p.slug}/`,
    ]),
  },
  "/races/": {
    count: [races.length, "大会"],
    links: races.slice(0, 3).map((r) => [r.name, `/races/${r.slug}/`]),
  },
  "/ranking/": {
    count: [rankings.length, "種類"],
    links: [
      ["決勝進出回数", "/ranking/finals/"],
      ["優勝回数", "/ranking/wins/"],
      ["事務所別", "/ranking/agencies/"],
      ["YouTube登録者数", "/ranking/youtube/"],
    ],
  },
  "/shitei/": {
    count: [masters.length, "組"],
    links: famous.map(([id]) => [label(`p:${id}`), nodeHref(`p:${id}`)]),
  },
  "/programs/": {
    count: [programIds.length, "番組"],
    links: [
      ["最新の放送", "/programs/latest/"],
      ...top(programIds, (id) => edgeIndex.get(id)?.length ?? 0).map(
        (id): [string, string] => [label(id), nodeHref(id)]
      ),
    ],
  },
  "/agencies/": {
    count: [db.agencies.length, "社"],
    links: top(db.agencies, (a) => agencySize.get(a.id) ?? 0).map((a) => [
      a.name,
      `/agencies/${a.id}/`,
    ]),
  },
  "/venues/": {
    count: [venues.length, "会場"],
    links: top(venues, (v) => v.lives.length).map((v) => [
      v.label,
      `/venues/${v.slug}/`,
    ]),
  },
  "/search/": {
    links: ["有吉", "NSC大阪1期"].map((q) => [
      `「${q}」で検索`,
      `/search/?q=${encodeURIComponent(q)}`,
    ]),
  },
  "/graph/": {
    count: [graph.edges.length, "本"],
    links: famous
      .slice(0, 2)
      .map(([id]) => [
        `${label(`p:${id}`)}の一門`,
        graphHref(`p:${id}`, "&mode=lineage"),
      ]),
  },
}

const css = `
.dir { list-style: none; padding: 0; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 1px; background: var(--line); border: 1px solid var(--line); border-radius: var(--radius); }
.dir li { position: relative; display: grid; grid-template-rows: auto auto 1fr; gap: .35rem; padding: 1rem 1.1rem; background: var(--surface); transition: background .15s; }
.dir li:hover { background: #fff; }
.dir-head { display: flex; align-items: baseline; justify-content: space-between; gap: .5rem; }
/* 見出しのリンクを枠いっぱいに広げ、近道のリンクだけその上に重ねる */
.dir-head a { font-size: 1.15rem; font-weight: 800; text-decoration: none; white-space: nowrap; }
.dir-head a::after { content: ""; position: absolute; inset: 0; }
.dir li:hover .dir-head a { color: var(--accent-text); }
.dir-head span { font-size: .75rem; font-weight: 700; color: var(--pop-text); white-space: nowrap; font-variant-numeric: tabular-nums; }
.dir p { font-size: .82rem; line-height: 1.55; color: var(--muted); }
.dir-links { display: flex; flex-wrap: wrap; gap: .1rem .8rem; align-self: end; }
.dir-links a { position: relative; font-size: .8rem; padding: .15rem 0; text-decoration-thickness: 1px; text-decoration-color: var(--line); }
.dir-links a:hover { text-decoration-color: var(--accent); }
/* 14件なので、最後の1件を広げて段の余りを埋める */
.dir li:last-child { grid-column-end: span 3; }
@media (max-width: 960px) {
  .dir { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .dir li:last-child { grid-column-end: span 2; }
}
@media (max-width: 700px) {
  .dir li:last-child { grid-column-end: auto; }
  .dir { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .dir li { padding: .8rem; gap: .2rem; }
  .dir-head a { font-size: 1.02rem; }
  .dir-head span { font-size: .7rem; }
  /* 指で押し分けにくいので、狭い画面では枠全体を1つのリンクにする */
  .dir-links { display: none; }
}
`

export const Directory: FC = () => (
  <>
    <style>{css}</style>
    <ul className="dir">
      {NAV.map(({ href, label: title, lead }) => {
        const { count, links } = guides[href]
        return (
          <li key={href}>
            <div className="dir-head">
              <Link href={href}>{title}</Link>
              {count && (
                <span>
                  {count[0].toLocaleString()}
                  {count[1]}
                </span>
              )}
            </div>
            <p>{lead}</p>
            <div className="dir-links">
              {links.map(([text, to]) => (
                <Link key={to} href={to}>
                  {text}
                </Link>
              ))}
            </div>
          </li>
        )
      })}
    </ul>
  </>
)
