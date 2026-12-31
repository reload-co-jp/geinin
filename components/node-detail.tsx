import Link from "next/link"
import { notFound } from "next/navigation"
import { ComponentProps, FC } from "react"
import { JsonLd } from "@/components/json-ld"
import { InArticleAd } from "@/components/in-article-ad"
import { MediaCharts, RaceChart } from "@/components/charts"
import { Heading, Profile } from "@/components/profile"
import {
  Cards,
  ConnectionSummary,
  FaqList,
  NextReads,
  RelatedPeople,
  Timeline,
} from "@/components/related"
import { TrackClicks } from "@/components/track-clicks"
import { Photo } from "@/components/photo"
import { years } from "@/app/doki/shared"
import { years as ageYears } from "@/app/age/shared"
import { birthdayHref } from "@/app/birthday/shared"
import { prefectures as fromPrefectures } from "@/app/from/shared"
import { terms } from "@/app/nsc/shared"
import { OTHER, ROWS, rowOf } from "@/app/list/shared"
import { GeiReasons } from "@/app/gei/link"
import { ShumiLinks } from "@/app/shumi/link"
import { reasonsOf } from "@/app/shumi/reasons"
import { prelimYears } from "@/app/m1/shared"
import {
  agencyName,
  geiOf,
  heldYearsOf,
  nodeInfo,
  raceIds,
  raceStagesOf,
  sameName,
} from "@/lib/db"
import { programYears, raceSeries } from "@/lib/charts"
import { newsMonthsOf } from "@/lib/news-timeline"
import { connectionSummary, relatedPeople, rivalCount } from "@/lib/connections"
import { M1, prelimHref } from "@/lib/m1"
import {
  graphHref,
  hasPage,
  nodeHref,
  parseRaceId,
  raceId,
  raceSlugs,
} from "@/lib/graph"
import {
  faqOf,
  recommendations,
  ringAfter,
  timelineOf,
  withRing,
} from "@/lib/related"
import {
  groupById,
  groupsOfPerson,
  membersOfGroup,
  personById,
  graph,
} from "@/lib/db"
import { nodeHref as nodeHrefLib } from "@/lib/graph"
import { formatFetchedAt } from "@/lib/news"

const SITE = "https://geinin.reload.co.jp"
const ageYearSet = new Set(ageYears.map(([y]) => y))

const homeOrder = new Map(
  fromPrefectures.map((p) => [p.slug, p.people.map((x) => x.id)])
)

// 出演番組数の推移を出すのに必要な、放送時期の分かる番組の数
const MIN_DATED_PROGRAMS = 3

// 芸人・グループ詳細ページ本体（サーバー側で生成）
// extra: ページごとの節（番組の放送時期など）
export const NodeDetail: FC<{
  nodeId: string
  extra?: ComponentProps<typeof Profile>["extra"]
}> = ({ nodeId, extra = [] }) => {
  const info = nodeInfo(nodeId)
  if (!info) notFound()
  const homonyms = sameName(nodeId)
  const race = parseRaceId(nodeId)
  const raceYears = race
    ? raceIds
        .flatMap((id) => {
          const r = parseRaceId(id)
          return r?.competition === race.competition ? [r.year] : []
        })
        .sort((a, b) => a - b)
    : []
  // 決勝に届かなかった組（準決勝・敗者復活戦など）と、M-1 は予選ページへの導線
  const raceStages = race ? raceStagesOf(race.competition, race.year) : []
  const prelimPage =
    race?.competition === M1 && prelimYears.includes(race.year)
      ? `/m1/${race.year}/`
      : null
  const prevYear = race && raceYears.findLast((y) => y < race.year)
  const nextYear = race && raceYears.find((y) => y > race.year)
  // 一覧・同期ページへの導線は芸人・グループのみ
  const listed = /^[pg]:/.test(nodeId)
  const row = listed
    ? [...ROWS, OTHER].find((r) => r.slug === rowOf(info.reading))
    : undefined
  const doki = nodeId.startsWith("p:")
    ? years.find(([, ps]) => ps.some((p) => p.id === nodeId))
    : undefined
  const dokiYear = doki?.[0]
  // 養成所（NSC）の同じ期の芸人。期の記載がある芸人だけ
  const self = nodeId.startsWith("p:") ? personById.get(nodeId.slice(2)) : null
  // 出身地の都道府県ページ（芸人のいる県だけページがある）
  const fromPref =
    self?.birthplace && fromPrefectures.find((p) => p.name === self.birthplace)
  const fromSlug = fromPref ? fromPref.slug : null
  const nscTerm =
    self?.training_school && self.training_school_term
      ? terms.find(
          (t) =>
            t.school === self.training_school &&
            t.term === self.training_school_term
        )
      : undefined
  // 関係のある芸人（相方・師弟・賞レース・事務所の決勝経験者）。ここに出した人は下の枠に重ねない
  const related = relatedPeople(nodeId)
  const relatedIds = new Set(related.flatMap((c) => c.items.map((r) => r.id)))
  // 人気順の上位に、期の並びで自分の直後に来る同期を足す（全員に同期からのリンクが付く）
  const termPeers = withRing(
    (nscTerm?.members ?? [])
      .filter((m) => `p:${m.id}` !== nodeId)
      .map((m) => ({ ...m, id: `p:${m.id}`, personId: m.id })),
    ringAfter(
      (nscTerm?.members ?? []).map((m) => `p:${m.id}`),
      nodeId
    )
  )
    .filter((m) => !relatedIds.has(m.id))
    .map(({ personId, ...m }) => ({
      id: m.id,
      name: m.name,
      photo: m.photo,
      personId,
      reason: [
        `${nscTerm?.label}の同期`,
        m.groups
          .filter((g) => !g.former)
          .map((g) => g.name)
          .join("・"),
        m.best,
      ]
        .filter(Boolean)
        .join(" / "),
    }))
  const crumbs: [string, string][] = [
    ["トップ", "/"],
    ...(race
      ? ([
          ["賞レース", "/races/"],
          [race.competition, `/races/${raceSlugs[race.competition]}/`],
        ] as [string, string][])
      : nodeId.startsWith("v:")
        ? ([["テレビ番組", "/programs/"]] as [string, string][])
        : ([
            ["一覧", "/list/"],
            ...(row ? [[row.label, `/list/${row.slug}/`]] : []),
          ] as [string, string][])),
    [info.name, nodeHref(nodeId)],
  ]
  // 芸人・グループだけ、年表・よくある質問と次に見る芸人を出す
  const timeline = listed ? timelineOf(nodeId, info) : []
  const faqs = listed ? faqOf(nodeId, info) : []
  const recs = listed
    ? recommendations(
        nodeId,
        doki && { year: doki[0], ids: doki[1].map((p) => p.id) },
        relatedIds
      )
    : null
  // 同じ都道府県出身の芸人。ほかの枠に出した人は除き、同期と同じく自分の直後の人も混ぜる
  const shownIds = new Set([
    nodeId,
    ...relatedIds,
    ...termPeers.slice(0, 8).map((m) => m.id),
    ...(recs
      ? [recs.near, recs.live, recs.agency, recs.prelim, recs.year, recs.age]
          .flat()
          .map((r) => r.id)
      : []),
  ])
  const homePeers = fromPref
    ? withRing(
        fromPref.people.filter((p) => !shownIds.has(p.id)),
        ringAfter(homeOrder.get(fromPref.slug)!, nodeId)
      )
        .slice(0, 8)
        .map((p) => ({
          id: p.id,
          name: p.label,
          photo: p.photo,
          reason: [`${fromPref.name}出身`, agencyName(p.agencyId)]
            .filter(Boolean)
            .join("・"),
        }))
    : []
  // この芸人のつながり（芸人のみ）。件数はリンク先の一覧と同じ数え方
  const dokiSelf = doki?.[1].find((p) => p.id === nodeId)
  const summary = connectionSummary(nodeId, {
    term: nscTerm && {
      label: nscTerm.label,
      href: nscTerm.href,
      count: nscTerm.members.length,
    },
    debut: doki && {
      year: doki[0],
      count: doki[1].length,
      estimated: !!dokiSelf?.estimated,
    },
    rivals: rivalCount(nodeId),
  })
  // プロフィール項目のリンク。期・同期のページがある項目だけ（デビュー年は同期ページの年と同じときのみ）
  const birthday = birthdayHref(nodeId)
  const factHrefs: Record<string, string> = {
    ...(birthday && { 生年月日: birthday }),
    ...(nscTerm && { 養成所: nscTerm.href }),
    ...(fromSlug && { 出身地: `/from/${fromSlug}/` }),
    ...(dokiYear &&
      self?.debut_date &&
      Number(self.debut_date.slice(0, 4)) === dokiYear && {
        デビュー: `/doki/${dokiYear}/`,
      }),
  }
  // 決勝に届かなかった記録は、その年の開催ページ（準決勝などの進出者も載る）か大会の歴代ページへ
  const raceIdSet = new Set(raceIds)
  const resultHref = (r: { competition: string; year: number }) => {
    const id = raceId(r.competition, r.year)
    return raceIdSet.has(id) && hasPage(id)
      ? nodeHref(id)
      : raceSlugs[r.competition]
        ? `/races/${raceSlugs[r.competition]}/`
        : null
  }
  // 所属コンビ・グループ（芸人）
  const personGroups = nodeId.startsWith("p:")
    ? (groupsOfPerson.get(nodeId.slice(2)) ?? [])
        .flatMap((m) => {
          const g = groupById.get(m.group_id)
          return g ? [{ ...g, former: m.status === "former" }] : []
        })
        .map((g) => ({
          id: g.id,
          name: g.name,
          type: { combi: "コンビ", trio: "トリオ", unit: "ユニット" }[
            g.group_type
          ],
          formation_date: g.formation_date,
          dissolution_date: g.dissolution_date,
          former: g.former,
        }))
        // 現在の所属を先に
        .toSorted(
          (a, b) =>
            Number(a.former || !!a.dissolution_date) -
            Number(b.former || !!b.dissolution_date)
        )
    : []
  // メンバー（コンビ・グループ）
  const groupMembers = nodeId.startsWith("g:")
    ? (membersOfGroup.get(nodeId.slice(2)) ?? [])
        .map((m) => personById.get(m.person_id))
        .filter((p): p is typeof p & { id: string; name: string } => !!p)
        .map((p) => ({
          id: p.id,
          name: p.name,
        }))
    : []
  const gei = geiOf(nodeId)
  const shumi = nodeId.startsWith("p:") ? reasonsOf(nodeId) : []
  // 成績とメディア露出の推移（グラフ）
  const races = listed ? raceSeries(info.results, heldYearsOf) : []
  const tv =
    listed && info.programs
      ? programYears(
          info.programs.items,
          Number(info.programs.fetched_at.slice(0, 4))
        )
      : null
  const tvShown = tv && tv.dated >= MIN_DATED_PROGRAMS && tv.years.length >= 2
  const newsCounts = listed ? newsMonthsOf(nodeId) : []
  return (
    // 見た目は app/reset.css の .nd（詳細パネルとは分ける）
    <article className="nd">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: crumbs.map(([name, href], i) => ({
            "@type": "ListItem",
            position: i + 1,
            name,
            item: `${SITE}${href}`,
          })),
        }}
      />
      {/* よくある質問は本文にだけ出す。FAQPage の構造化データは 2023年8月から
          Google のリッチリザルト対象が政府・医療系の権威あるサイトに限られたため出さない */}
      <nav aria-label="パンくずリスト" style={{ fontSize: ".75rem" }}>
        {crumbs.map(([name, href], i) => (
          <span key={href}>
            {i > 0 && " › "}
            {i < crumbs.length - 1 ? <Link href={href}>{name}</Link> : name}
          </span>
        ))}
      </nav>
      <Heading info={info} level={1} />
      {race && (
        <nav
          aria-label="開催年"
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginTop: ".5rem",
            fontSize: ".875rem",
          }}
        >
          <span>
            {prevYear && (
              <Link href={nodeHref(raceId(race.competition, prevYear))}>
                ← {prevYear}
              </Link>
            )}
          </span>
          <span>
            <Link href={`/races/${raceSlugs[race.competition]}/`}>
              歴代決勝
            </Link>
            {prelimPage && (
              <>
                {" ・ "}
                <Link href={prelimPage}>予選の結果</Link>
              </>
            )}
          </span>
          <span>
            {nextYear && (
              <Link href={nodeHref(raceId(race.competition, nextYear))}>
                {nextYear} →
              </Link>
            )}
          </span>
        </nav>
      )}
      {homonyms.length > 0 && (
        <p style={{ fontSize: ".8rem", marginTop: ".5rem" }}>
          同名の登録:{" "}
          {homonyms.map((n, i) => (
            <span key={n.id}>
              {i > 0 && "、"}
              <Link href={nodeHref(n.id)}>{n.label}</Link>
              {agencyName(n.agencyId) && `（${agencyName(n.agencyId)}）`}
            </span>
          ))}
          <span style={{ color: "var(--muted)" }}>
            {" "}
            ※別人か同一人物の重複登録かは未確認
          </span>
        </p>
      )}
      <p style={{ margin: "1rem 0" }}>
        {/* /graph/?focus=… はどれも /graph/ を canonical とする同じページで、
            個別ページごとにクロールされてインデックス未登録が増えるので nofollow */}
        <Link
          href={graphHref(nodeId)}
          rel="nofollow"
          style={{ fontSize: ".875rem" }}
          data-ev="graph_open"
          data-source-person-id={nodeId}
        >
          相関図で見る →
        </Link>
        {info.links.some((l) => l.kind === "master") && (
          <Link
            href="/shitei/"
            style={{ marginLeft: "1rem", fontSize: ".875rem" }}
          >
            師弟関係の系譜 →
          </Link>
        )}
        {nscTerm && termPeers.length > 0 && (
          <Link
            href={nscTerm.href}
            style={{ marginLeft: "1rem", fontSize: ".875rem" }}
          >
            {nscTerm.label}の同期芸人 →
          </Link>
        )}
        {dokiYear && (
          <Link
            href={`/doki/${dokiYear}/`}
            style={{ marginLeft: "1rem", fontSize: ".875rem" }}
          >
            {dokiYear}年デビューの同期芸人 →
          </Link>
        )}
      </p>
      {/* 芸人・コンビページは本文が長いのでプロフィール前にも1枠 */}
      {/^[pg]:/.test(nodeId) && <InArticleAd />}
      <TrackClicks />
      <Profile
        info={info}
        toc
        factHrefs={factHrefs}
        resultHref={resultHref}
        extra={[
          ...extra,
          ...(gei.length > 0
            ? [
                {
                  title: "芸の種類",
                  body: <GeiReasons entries={gei} />,
                  position: "top" as const,
                  id: "gei",
                },
              ]
            : []),
          ...(shumi.length > 0
            ? [
                {
                  // 番組への出演だけでは本人の趣味と言い切れない。記事はくわしいことを伝えるものだけ
                  title: shumi.some((r) => r.member || r.notes.length)
                    ? "趣味・特技"
                    : "趣味・特技に関する番組出演",
                  body: <ShumiLinks reasons={shumi} />,
                  position: "top" as const,
                  id: "shumi",
                },
              ]
            : []),
          ...(races.length > 0
            ? [
                {
                  title: "賞レース成績の推移",
                  body: <RaceChart name={info.name} series={races} />,
                  position: "top" as const,
                  id: "race-chart",
                },
              ]
            : []),
          ...(tvShown || newsCounts.length > 0
            ? [
                {
                  title: "メディア露出の推移",
                  body: (
                    <MediaCharts
                      name={info.name}
                      tv={
                        tvShown
                          ? {
                              ...tv,
                              total: info.programs!.items.length,
                              fetchedAt: info.programs!.fetched_at,
                            }
                          : null
                      }
                      news={newsCounts}
                    />
                  ),
                  position: "top" as const,
                  id: "media-chart",
                },
              ]
            : []),
          ...(summary.length > 0
            ? [
                {
                  title: `${info.name}のつながり`,
                  body: (
                    <ConnectionSummary
                      nodeId={nodeId}
                      name={info.name}
                      items={summary}
                    />
                  ),
                  position: "top" as const,
                  id: "connections",
                },
              ]
            : []),
          ...(related.length > 0
            ? [
                {
                  title: `${info.name}と関係のある芸人`,
                  body: <RelatedPeople nodeId={nodeId} categories={related} />,
                  position: "bottom" as const,
                  id: "related",
                },
              ]
            : []),
          ...raceStages.map(({ stage, entrants }) => ({
            title: `${info.name.replace(/ 決勝$/, "")} ${stage}進出`,
            body: (
              <>
                {/* 組の多い段階（準々決勝など）は写真を付けず名前だけ並べる */}
                {entrants.length <= 40 ? (
                  <ul className="pf-cast">
                    {entrants.map((e) => (
                      <li key={e.id}>
                        <Photo src={e.photo} size={48} />
                        <span className="pf-cast-body">
                          <Link
                            href={nodeHrefLib(e.id)}
                            style={{ fontWeight: "bold" }}
                          >
                            {e.name}
                          </Link>
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p style={{ fontSize: ".85rem", lineHeight: 1.9 }}>
                    {entrants.map((e, i) => (
                      <span key={e.id}>
                        {i > 0 && " ／ "}
                        <Link href={nodeHrefLib(e.id)}>{e.name}</Link>
                      </span>
                    ))}
                  </p>
                )}
                {race && prelimHref(race.competition, race.year, stage) && (
                  <p className="pf-small">
                    <Link
                      href={prelimHref(race.competition, race.year, stage)!}
                    >
                      {stage}の出場コンビをすべて見る →
                    </Link>
                  </p>
                )}
              </>
            ),
            position: "bottom" as const,
          })),
          ...(personGroups.length > 0
            ? [
                {
                  title: `${info.name}が所属するコンビ・グループ`,
                  id: "groups",
                  body: (
                    <ul className="pf-list">
                      {personGroups.map((g) => (
                        <li key={g.id}>
                          <Link
                            href={nodeHrefLib(`g:${g.id}`)}
                            style={{ fontWeight: "bold" }}
                          >
                            {g.name}
                          </Link>
                          <span className="pf-muted pf-small">
                            {" "}
                            ({g.type})
                            {g.formation_date &&
                              ` ${g.formation_date.slice(0, 4)}年結成`}
                            {g.dissolution_date &&
                              `～${g.dissolution_date.slice(0, 4)}年解散`}
                          </span>
                          {(g.former || g.dissolution_date) && (
                            <span className="pf-muted pf-small">
                              {" "}
                              {g.former
                                ? "過去に所属していたコンビ・グループ"
                                : "解散したコンビ・グループ"}
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  ),
                  position: "top" as const,
                },
              ]
            : []),
          ...(groupMembers.length > 0
            ? [
                {
                  title: `${info.name}のメンバー`,
                  body: (
                    <ul className="pf-cast">
                      {groupMembers.map((m) => (
                        <li key={m.id}>
                          <Photo
                            src={graph.nodes.get(`p:${m.id}`)?.photo ?? null}
                            size={48}
                          />
                          <span className="pf-cast-body">
                            <Link
                              href={nodeHrefLib(`p:${m.id}`)}
                              style={{ fontWeight: "bold" }}
                            >
                              {m.name}
                            </Link>
                          </span>
                        </li>
                      ))}
                    </ul>
                  ),
                  position: "top" as const,
                },
              ]
            : []),
          ...(timeline.length >= 2
            ? [
                {
                  title: "年表",
                  body: <Timeline entries={timeline} />,
                  position: "top" as const,
                },
              ]
            : []),
          ...(nscTerm && termPeers.length > 0
            ? [
                {
                  title: `${info.name}と同期（${nscTerm.label}）の芸人`,
                  body: (
                    <>
                      <Cards
                        items={termPeers.slice(0, 8)}
                        size={48}
                        source={nodeId}
                        rel="nsc_doki"
                      />
                      <p className="pf-small">
                        <Link href={nscTerm.href}>
                          {nscTerm.label}の芸人をすべて見る（
                          {nscTerm.members.length}人）→
                        </Link>
                      </p>
                    </>
                  ),
                  position: "top" as const,
                },
              ]
            : []),
          ...(recs?.agency.length
            ? [
                {
                  title: `${info.name}と同じ${agencyName(recs.agencyId) || "事務所"}の芸人`,
                  body: (
                    <>
                      <Cards
                        items={recs.agency.slice(0, 8)}
                        size={48}
                        source={nodeId}
                        rel="agency"
                      />
                      {recs.agencyId && (
                        <p className="pf-small">
                          <Link href={`/agencies/${recs.agencyId}/`}>
                            {agencyName(recs.agencyId)}所属の芸人をすべて見る →
                          </Link>
                        </p>
                      )}
                    </>
                  ),
                  position: "bottom" as const,
                },
              ]
            : []),
          ...(dokiYear && recs?.year.length
            ? [
                {
                  title: `${info.name}と同じ${dokiYear}年デビューの芸人`,
                  body: (
                    <>
                      <Cards
                        items={recs.year.slice(0, 8)}
                        size={48}
                        source={nodeId}
                        rel="debut_doki"
                      />
                      <p className="pf-small">
                        <Link href={`/doki/${dokiYear}/`}>
                          {dokiYear}年デビューの同期芸人をすべて見る →
                        </Link>
                      </p>
                    </>
                  ),
                  position: "bottom" as const,
                },
              ]
            : []),
          ...(fromPref && homePeers.length > 0
            ? [
                {
                  title: `${info.name}と同じ${fromPref.name}出身の芸人`,
                  body: (
                    <>
                      <Cards
                        items={homePeers}
                        size={48}
                        source={nodeId}
                        rel="hometown"
                      />
                      <p className="pf-small">
                        <Link href={`/from/${fromPref.slug}/`}>
                          {fromPref.name}出身の芸人をすべて見る（
                          {fromPref.people.length}人）→
                        </Link>
                      </p>
                    </>
                  ),
                  position: "bottom" as const,
                },
              ]
            : []),
          ...(recs?.venues.length
            ? [
                {
                  title: `${info.name}がよく出演する劇場`,
                  body: (
                    <ul className="nd-chips">
                      {recs.venues.slice(0, 5).map((v) => (
                        <li key={v.slug}>
                          <Link className="chip" href={`/venues/${v.slug}/`}>
                            {v.name}
                            <small>{v.count}公演</small>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ),
                  position: "bottom" as const,
                },
              ]
            : []),
          ...(recs?.prelim.length
            ? [
                {
                  title: `${info.name}とM-1予選で同じ組だった芸人`,
                  body: (
                    <Cards
                      items={recs.prelim.slice(0, 8)}
                      size={48}
                      source={nodeId}
                      rel="prelim"
                    />
                  ),
                  position: "bottom" as const,
                },
              ]
            : []),
          ...(faqs.length > 0
            ? [
                {
                  title: "よくある質問",
                  body: <FaqList faqs={faqs} />,
                  position: "bottom" as const,
                },
              ]
            : []),
          ...(info.news?.items.length
            ? [
                {
                  title: "関連ニュース",
                  body: (
                    <>
                      <ul className="pf-list">
                        {info.news.items.map((article, i) => (
                          <li key={i}>
                            <a
                              href={article.link}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{
                                fontWeight: "bold",
                                textDecoration: "underline",
                              }}
                            >
                              {article.title}
                            </a>
                            <span className="pf-muted pf-small">
                              {" "}
                              {article.source}
                              {article.pubDate &&
                                ` ${new Date(article.pubDate).toLocaleDateString("ja-JP", { month: "short", day: "numeric" })}`}
                            </span>
                          </li>
                        ))}
                      </ul>
                      <p className="pf-muted pf-small">
                        Google News（{formatFetchedAt(info.news.fetched_at)}
                        時点）より
                      </p>
                    </>
                  ),
                  position: "bottom" as const,
                },
              ]
            : []),
        ]}
        renderOther={(l) => (
          <Link href={nodeHref(l.other)} style={{ fontWeight: "bold" }}>
            {l.otherName}
          </Link>
        )}
      />
      {recs && (
        <NextReads
          nodeId={nodeId}
          name={info.name}
          {...recs}
          // 事務所・予選・同期（デビュー年）の枠は本文の節に出しているので重ねない
          agency={[]}
          prelim={[]}
          venues={[]}
          year={dokiYear ? [] : recs.year}
          agencyName={agencyName(recs.agencyId)}
          group={nodeId.startsWith("g:")}
          dokiHref={dokiYear ? `/doki/${dokiYear}/` : null}
          ageHref={
            recs.birthYear && ageYearSet.has(recs.birthYear)
              ? `/age/${recs.birthYear}/`
              : null
          }
        />
      )}
      <p style={{ fontSize: ".8rem", marginTop: "1.5rem" }}>
        <a
          href={`https://github.com/reload-co-jp/geinin/issues/new?title=${encodeURIComponent(`情報の誤り: ${info.name}`)}&body=${encodeURIComponent(`${SITE}${nodeHref(nodeId)}\n\n誤っている箇所:\n正しい内容:\n根拠（URLなど）:`)}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          掲載情報の誤りを報告する
        </a>
      </p>
      <InArticleAd />
    </article>
  )
}
