import Link from "next/link"
import { notFound } from "next/navigation"
import { agencyProfiles } from "@/data/agency-profiles"
import {
  agencyEnoughListed,
  agencyIndexable,
  agencyListed,
  agencyName,
  db,
  edgeIndex,
  resultsOf,
} from "@/lib/db"
import { nodeHref, raceId } from "@/lib/graph"
import { AdSplit } from "@/components/ad-split"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { CrossLinks } from "@/components/cross-links"
import { InArticleAd } from "@/components/in-article-ad"
import { Photo } from "@/components/photo"
import { Pager } from "@/components/pager"
import { extraPages, pageHref, pageSlice, pageTitle } from "@/lib/paging"

const of = <T extends { agency_id: string | null; reading: string }>(
  xs: T[],
  id: string
) =>
  xs
    .filter((x) => x.agency_id === id)
    .toSorted((a, b) => a.reading.localeCompare(b.reading, "ja"))

// 関係（相方・師弟・共演・賞レースなど）の多い順に代表的な名前を挙げる
const notable = (id: string, n: number) => {
  const names = [
    ...of(db.groups, id).map((g) => ({ key: `g:${g.id}`, name: g.name })),
    ...of(db.people, id).map((p) => ({ key: `p:${p.id}`, name: p.name })),
  ]
    .toSorted(
      (a, b) =>
        (edgeIndex.get(b.key)?.length ?? 0) -
        (edgeIndex.get(a.key)?.length ?? 0)
    )
    .map((x) => x.name)
  // 同一人物が重複して登録されていることがある
  return [...new Set(names)].slice(0, n)
}

// 所属する芸人・コンビ名義での賞レース優勝（新しい順）
const winsOf = (id: string) => {
  const wins = new Map(
    [
      ...of(db.groups, id).map((g) => ({ key: `g:${g.id}`, name: g.name })),
      ...of(db.people, id).map((p) => ({ key: `p:${p.id}`, name: p.name })),
    ].flatMap(({ key, name }) =>
      resultsOf(key)
        .filter(
          (r) => r.entrant_id === key && r.stage === "決勝" && r.rank === 1
        )
        .map((r) => [
          `${r.competition_name}${r.year}${name}`,
          { key, name, competition: r.competition_name, year: r.year },
        ])
    )
  )
  return [...wins.values()].toSorted(
    (a, b) =>
      b.year - a.year || a.competition.localeCompare(b.competition, "ja")
  )
}

// 中身のある芸人・コンビだけを並べる。載せられる組が少ない事務所では、
// たどれるように全員を並べる
const listed = (id: string) => {
  const { groups, people } = agencyEnoughListed(id)
    ? agencyListed(id)
    : { groups: db.groups, people: db.people }
  return { groups: of(groups, id), people: of(people, id) }
}

// 1ページに並べる芸人・コンビの数（吉本興業は4,000組を超える）
export const AGENCY_PAGE_SIZE = 400

// 優勝の一覧に並べる件数の上限
const WINS_SHOWN = 20

// グループ → 芸人の順に1列に並べてページで区切る
const entries = (id: string) => {
  const { groups, people } = listed(id)
  return [
    ...groups.map((g) => ({ kind: "g" as const, g })),
    ...people.map((p) => ({ kind: "p" as const, p })),
  ]
}

export const agencyExtraPages = () =>
  db.agencies.flatMap((a) =>
    extraPages(entries(a.id).length, AGENCY_PAGE_SIZE).map((n) => ({
      id: a.id,
      n,
    }))
  )

export const agencyTotal = (id: string) => entries(id).length

export const agencyMetadata = (id: string, page: number) => {
  const name = agencyName(id)
  // 事務所の説明の最初の文は1ページ目だけに入れ、2ページ目以降と重ならないようにする
  const intro =
    page === 1 ? (agencyProfiles[id]?.text[0].match(/^.*?。/)?.[0] ?? "") : ""
  return name
    ? {
        title: pageTitle(`${name}所属の芸人・コンビ一覧`, page),
        description: `${page > 1 ? `${page}ページ目。` : intro}${name}に所属するお笑い芸人・コンビ・グループの一覧（${of(db.groups, id).length}組・${of(db.people, id).length}人）。${notable(id, 6).join("・")}など`,
        alternates: { canonical: pageHref(`/agencies/${id}/`, page) },
        ...(!agencyIndexable(id) && {
          robots: { index: false, follow: true },
        }),
      }
    : {}
}

export const AgencyView = ({ id, page }: { id: string; page: number }) => {
  const name = agencyName(id)
  if (!name) notFound()
  const allGroups = of(db.groups, id).length
  const allPeople = of(db.people, id).length
  const all = entries(id)
  const shown = pageSlice(all, AGENCY_PAGE_SIZE, page)
  const groups = shown.flatMap((e) => (e.kind === "g" ? [e.g] : []))
  const people = shown.flatMap((e) => (e.kind === "p" ? [e.p] : []))
  const groupTotal = all.filter((e) => e.kind === "g").length
  const base = `/agencies/${id}/`
  const profile = page === 1 ? agencyProfiles[id] : undefined
  const wins = page === 1 ? winsOf(id) : []
  const pager = (
    <Pager base={base} page={page} total={all.length} size={AGENCY_PAGE_SIZE} />
  )
  return (
    <div
      style={{
        maxWidth: 1000,
        margin: "0 auto",
        display: "grid",
        gap: "2rem",
        fontSize: ".875rem",
      }}
    >
      <Breadcrumbs
        items={[
          ["トップ", "/"],
          ["事務所", "/agencies/"],
          [name, base],
          ...(page > 1
            ? ([[`${page}ページ目`, pageHref(base, page)]] as [
                string,
                string,
              ][])
            : []),
        ]}
      />
      <h1 className="page-title">
        {name}所属の芸人・コンビ{page > 1 && `（${page}ページ目）`}
      </h1>
      {allGroups + allPeople > 0 && (
        <p className="lead">
          {name}
          に所属するお笑い芸人・コンビの一覧です（登録はグループ{allGroups}
          組・芸人
          {allPeople}人）。主な所属芸人は{notable(id, 6).join("・")}
          など。名前から相方・同期・賞レース成績などの詳細ページへ移動できます。
          {all.length < allGroups + allPeople &&
            "M-1グランプリのエントリー情報しか登録のない芸人・コンビは一覧に載せていません。"}
        </p>
      )}
      {profile && (
        <section>
          <h2 className="section-title">{name}とは</h2>
          {profile.text.map((t) => (
            <p key={t} style={{ lineHeight: 1.8, marginBottom: ".5rem" }}>
              {t}
            </p>
          ))}
          <p className="pf-muted pf-small">
            出典:{" "}
            {profile.sources.map((s, i) => (
              <span key={s.url}>
                {i > 0 && "、"}
                <a href={s.url} target="_blank" rel="noopener noreferrer">
                  {s.label}
                </a>
              </span>
            ))}
          </p>
        </section>
      )}
      {wins.length > 0 && (
        <section>
          <h2 className="section-title">所属芸人の賞レース優勝</h2>
          <p style={{ lineHeight: 1.8 }}>
            {wins.slice(0, WINS_SHOWN).map((w, i) => (
              <span key={`${w.competition}${w.year}${w.key}`}>
                {i > 0 && "、"}
                <Link href={nodeHref(w.key)}>{w.name}</Link>（
                <Link href={nodeHref(raceId(w.competition, w.year))}>
                  {w.competition}
                  {w.year}
                </Link>
                ）
              </span>
            ))}
            {wins.length > WINS_SHOWN && `など、計${wins.length}回`}。
          </p>
          <p className="pf-muted pf-small">
            現在の所属をもとに、当サイトに登録のある優勝を集計しています。ほかの事務所に所属していたときの優勝も含みます。
          </p>
        </section>
      )}
      {pager}
      {groups.length > 0 && (
        <section>
          <h2 className="section-title">グループ（{groupTotal}組）</h2>
          <AdSplit items={groups} size={80}>
            {(part) => (
              <ul className="pf-cast">
                {part.map((g) => (
                  <li key={g.id}>
                    <Photo src={g.photo_url} size={64} />
                    <span className="pf-cast-body">
                      <Link href={`/groups/${g.id}/`}>{g.name}</Link>
                      {g.dissolution_date && (
                        <span className="pf-muted pf-small">
                          {g.dissolution_date}解散
                        </span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </AdSplit>
        </section>
      )}
      <InArticleAd />
      {people.length > 0 && (
        <section>
          <h2 className="section-title">芸人（{all.length - groupTotal}人）</h2>
          <AdSplit items={people} size={80}>
            {(part) => (
              <ul className="pf-cast">
                {part.map((p) => (
                  <li key={p.id}>
                    <Photo src={p.photo_url} size={64} />
                    <span className="pf-cast-body">
                      <Link href={`/people/${p.id}/`}>{p.name}</Link>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </AdSplit>
        </section>
      )}
      {pager}
      {page === 1 && (
        <CrossLinks
          name={`${name}所属の芸人`}
          ids={all.flatMap((e) => (e.kind === "p" ? [`p:${e.p.id}`] : []))}
          exclude={["agency"]}
        />
      )}
    </div>
  )
}
