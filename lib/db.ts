// サーバー側（静的生成時）専用。クライアントへは /data/*.json で必要な分だけ配信する
import { db as manual } from "@/data/db"
import agencies from "@/data/agencies.json"
import debuts from "@/data/debuts.json"
import wikiProfiles from "@/data/wiki-profiles.json"
import commonsPhotos from "@/data/commons-photos.json"
import vipPhotos from "@/data/vip-photos.json"
import yoshimoto from "@/data/yoshimoto.json"
import programInfoDump from "@/data/program-info.json"
import programs from "@/data/programs.json"
import youtube from "@/data/youtube.json"
import xDump from "@/data/x.json"
import livesDump from "@/data/lives.json"
import m1Formation from "@/data/m1-formation.json"
import m1PrelimsDump from "@/data/m1-prelims.json"
import m1Members from "@/data/m1-members.json"
import entrants from "@/data/semifinal-entrants.json"
import mentioned from "@/data/mentioned.json"
import updates from "@/data/updates.json"
import departuresDump from "@/data/departures.json"
import semifinals from "@/data/semifinals.json"
import agencyBirths from "@/data/agency-births.json"
import geiWiki from "@/data/gei-wiki.json"
import { excludedGei, manualGei, smallRaceGei } from "@/data/gei"
import {
  M1,
  dropStaleDissolutions,
  mergeM1Formation,
  mergeM1Members,
  mergeM1Prelims,
  prelimPeers,
  resolver,
  stageRank,
  nodeId as m1NodeId,
  type M1FormationDump,
  type M1MembersDump,
  type M1PrelimsDump,
} from "@/lib/m1"
import { livesIndex, type LivesDump } from "@/lib/lives"
import {
  mergeEntrants,
  mergeSemifinals,
  unlinkedSemifinals,
  type EntrantsDump,
  type SemifinalsDump,
} from "@/lib/semifinals"
import { buildVenues, liveRelations } from "@/lib/venues"
import {
  mergeAgencies,
  mergeAgencyBirths,
  type AgencyBirthsDump,
  type AgencyDump,
} from "@/lib/agencies"
import { mergeDebuts, type DebutDump } from "@/lib/debuts"
import {
  mergeFallbackPhotos,
  photoCreditOf,
  type FallbackPhotosDump,
} from "@/lib/fallback-photos"
import { mergeWikiProfiles, type WikiProfileDump } from "@/lib/wiki-profiles"
import {
  buildGraph,
  indexEdges,
  parseRaceId,
  programId,
  rankLabel,
  raceId,
  STATUS_LABEL,
} from "@/lib/graph"
import { linkInfos, termInfo, type NodeInfo } from "@/lib/node-info"
import type { Confidence } from "@/lib/types"
import type { ProgramsDump } from "@/lib/programs"
import {
  applyAliases,
  factPeriod,
  hasSubstance,
  isOngoing,
  programAliases,
  programDescription,
  type ProgramFacts,
  type ProgramInfoDump,
} from "@/lib/program-info"
import {
  mergeYoshimoto,
  type YoshimotoDump,
  type YoshimotoProfile,
} from "@/lib/yoshimoto"
import {
  duringMembership,
  mergeDepartures,
  type DeparturesDump,
} from "@/lib/departures"
import { applyUpdates, type UpdatesDump } from "@/lib/updates"
import { youtubeIndex, type YoutubeDump } from "@/lib/youtube"
import { xIndex, type XDump } from "@/lib/x"
import { newsStore, relevantNews } from "@/lib/news"
import { geiIndex, geiOfNode, type GeiWikiDump } from "@/lib/gei"

export const m1Prelims = m1PrelimsDump as M1PrelimsDump
const officialDb = applyUpdates(
  mergeEntrants(
    mergeEntrants(
      mergeAgencies(
        mergeYoshimoto(manual, yoshimoto as YoshimotoDump),
        agencies as AgencyDump
      ),
      entrants as unknown as EntrantsDump
    ),
    // 特集記事・番組・組のページに名前が出ていたが、ほかの出典になかった芸人・組
    mentioned as unknown as EntrantsDump
  ),
  updates as unknown as UpdatesDump
)
// 生年月日は事務所公式、M-1 公式のメンバー欄、Wikipedia の順に採る
const birthDb = mergeM1Members(
  mergeAgencyBirths(
    officialDb,
    agencies as AgencyDump,
    agencyBirths as AgencyBirthsDump
  ),
  m1Members as M1MembersDump
)
// 事務所公式の詳細ページ・M-1 公式のメンバー欄でしか分からない生年月日（isThin では情報量に数えない）
const filledBirths = new Set(
  birthDb.people
    .filter(
      (p, i) =>
        p.birth_date &&
        !officialDb.people[i].birth_date &&
        !(wikiProfiles as WikiProfileDump).nodes[`p:${p.id}`]?.birth_date
    )
    .map((p) => `p:${p.id}`)
)
export const departures = departuresDump as unknown as DeparturesDump
const fallbackPhotos: FallbackPhotosDump[] = [commonsPhotos, vipPhotos]
const mergedDb = mergeDepartures(
  mergeSemifinals(
    dropStaleDissolutions(
      mergeM1Prelims(
        mergeM1Formation(
          mergeWikiProfiles(
            mergeDebuts(birthDb, debuts as DebutDump),
            wikiProfiles as WikiProfileDump
          ),
          m1Formation as M1FormationDump
        ),
        m1Prelims
      ),
      birthDb
    ),
    semifinals as SemifinalsDump
  ),
  departures
)
export const db = mergeFallbackPhotos(mergedDb, fallbackPhotos)
// M-1 予選で同じ日・同じ会場に出た組
export const prelimPeersOf = prelimPeers(db, m1Prelims)
const m1Find = resolver(db)
// M-1 公式のコンビ番号ページ（または一意な名前）→ ノード id
export const m1NodeOf = (url: string, name: string) => {
  const e = m1Find(url, name)
  return e ? m1NodeId(e) : null
}
// 準決勝に進んだが当サイトに登録のない名前（準決勝進出回数の集計用）
export const semifinalsUnlinked = unlinkedSemifinals(
  db,
  semifinals as SemifinalsDump,
  m1Prelims.results
    .filter((p) => p.stage === "準決勝" && !m1NodeOf(p.url, p.name))
    .map((p) => ({ name: p.name, competition: M1, year: p.year }))
)
const programInfos = programInfoDump as ProgramInfoDump
// 書き方の違う番組名 → まとめ先の番組名
const programAlias = programAliases(programs as ProgramsDump, programInfos)
const programDump = applyAliases(programs as ProgramsDump, programAlias)
export const graph = buildGraph(db, programDump)
export const edgeIndex = indexEdges(graph)

export const personById = new Map(db.people.map((p) => [p.id, p]))
export const groupById = new Map(db.groups.map((g) => [g.id, g]))
export const groupsOfPerson = Map.groupBy(db.memberships, (m) => m.person_id)
export const membersOfGroup = Map.groupBy(db.memberships, (m) => m.group_id)
const agencyById = new Map(db.agencies.map((a) => [a.id, a.name]))
const sourceById = new Map(db.sources.map((s) => [s.id, s]))
const relById = new Map(db.relationships.map((r) => [r.id, r]))
const membershipById = new Map(
  db.memberships.map((m) => [`m:${m.person_id}:${m.group_id}`, m])
)
export const youtubeOf = youtubeIndex(youtube as YoutubeDump)
export const youtubeDump = youtube as YoutubeDump
const xIndexed = xIndex(xDump as XDump)
const newsOf = newsStore()
// 静的書き出しなのでビルド日（日本時間）より前の公演は出さない
const livesOf = livesIndex(
  livesDump,
  new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Tokyo" })
)

// 劇場ページ（公演数の多い会場）と、芸人ごとの出演会場・ライブ共演者
export const today = new Date().toLocaleDateString("sv-SE", {
  timeZone: "Asia/Tokyo",
})
export const livesFetchedAt = livesDump.fetched_at
export const venues = buildVenues(livesDump as LivesDump)
export const venueBySlug = new Map(venues.map((v) => [v.slug, v]))
const venueSlugOf = new Map(venues.map((v) => [v.name, v.slug]))
export const { venuesOf, costarsOf } = liveRelations(livesDump as LivesDump)

// 同名の芸人・グループ（別人か重複登録かはデータからは判定しない）
const byLabel = Map.groupBy(
  [...graph.nodes.values()].filter(
    (n) => n.kind === "person" || n.kind === "group"
  ),
  (n) => n.label
)
export const sameName = (nodeId: string) =>
  (byLabel.get(graph.nodes.get(nodeId)?.label ?? "") ?? []).filter(
    (n) => n.id !== nodeId
  )

// 本人専用の出典URL（公式プロフィール等）。複数の芸人で共有する総合ページは除く
const sourceUses = Map.groupBy(
  [...db.people, ...db.groups].flatMap((n) => n.source_ids),
  (id) => sourceById.get(id)?.source_url
)
export const ownUrls = (sourceIds: string[]) =>
  sourceIds.flatMap((id) => {
    const url = sourceById.get(id)?.source_url
    return url && sourceUses.get(url)?.length === 1 ? [url] : []
  })

// 個人には本人専用の出典ページ（コンビで共有しないもの）に載るアカウントだけを付ける
export const xOf = (sourceIds: string[], personal: boolean) =>
  xIndexed(
    personal
      ? sourceIds.filter(
          (id) => sourceUses.get(sourceById.get(id)?.source_url)?.length === 1
        )
      : sourceIds,
    personal
  )

export const agencyName = (id: string | null) =>
  (id && agencyById.get(id)) ?? null

export const CONFIDENCE_LABEL: Record<Confidence, string> = {
  high: "確度高",
  medium: "確度中",
  low: "確度低",
}

const resultsByEntrant = Map.groupBy(db.competitionResults, (r) => r.entrant_id)
// 賞レースの成績（古い順）。個人は本人のピン出場に加え、在籍していた年の所属グループの出場も含める
export const resultsOf = (nodeId: string) =>
  [
    ...(resultsByEntrant.get(nodeId) ?? []),
    ...(nodeId.startsWith("p:")
      ? (groupsOfPerson.get(nodeId.slice(2)) ?? []).flatMap((m) =>
          (resultsByEntrant.get(`g:${m.group_id}`) ?? []).filter((r) =>
            duringMembership(m, r)
          )
        )
      : []),
  ].toSorted((a, b) => a.year - b.year)

// 大会の開催年（準決勝以前だけが登録されている年を含む、古い順）
const heldYears = new Map(
  [...Map.groupBy(db.competitionResults, (r) => r.competition_name)].map(
    ([name, rs]) => [name, [...new Set(rs.map((r) => r.year))].toSorted()]
  )
)
export const heldYearsOf = (competition: string) =>
  heldYears.get(competition) ?? []

// Wikipedia に載っているテレビ出演番組。無ければ空
export const programsOf = (nodeId: string) =>
  programDump.nodes[nodeId]?.items ?? []
export const programsFetchedAt = programDump.fetched_at

const careerOf = (
  since: string | null,
  until: string | null,
  kind: "デビュー" | "結成"
) =>
  since
    ? {
        kind,
        since: Number(since.slice(0, 4)),
        until: until ? Number(until.slice(0, 4)) : null,
      }
    : null

// "1982-04-01" → "1982年4月1日"。部分日付はある分だけ
const jaDate = (d: string) =>
  /^\d{4}(-\d{2}){0,2}$/.test(d)
    ? d
        .split("-")
        .map((n, i) => `${Number(n)}${"年月日"[i]}`)
        .join("")
    : d

const sourceInfos = (ids: Iterable<string>): NodeInfo["sources"] =>
  [...ids].flatMap((sid) => {
    const s = sourceById.get(sid)
    return s
      ? [
          {
            id: s.id,
            name: s.source_name,
            url: s.source_url,
            checked_at: s.checked_at,
            ...(s.notes && { notes: s.notes }),
          },
        ]
      : []
  })

// 番組名（まとめ先）→ 番組記事の事実項目。まとめた名前の側で調べられていてもよい
const factsByTitle = new Map<string, ProgramFacts>()
for (const [title, facts] of Object.entries(programInfos.programs)) {
  const main = programAlias.get(title) ?? title
  if (main === title || !factsByTitle.has(main)) factsByTitle.set(main, facts)
}
export const programFactsOf = (nodeId: string) =>
  factsByTitle.get(nodeId.slice(2)) ?? null
export const programInfoFetchedAt = programInfos.fetched_at

// まとめる前に番組ページのあった番組名と、まとめ先のノード id。元の URL は移転先を示すページにする
export const movedPrograms = [...programAlias].flatMap(([title, main]) =>
  Object.values((programs as ProgramsDump).nodes).filter(({ items }) =>
    items.some((p) => p.title === title)
  ).length >= 2 && graph.nodes.has(programId(main))
    ? [{ title, to: programId(main) }]
    : []
)
const otherTitles = Map.groupBy(programAlias.keys(), (t) =>
  programAlias.get(t)!
)

// テレビ番組ごとの詳細。出演者と、各出演者の Wikipedia 記事に書かれた期間
const programInfo = (nodeId: string): NodeInfo | null => {
  const node = graph.nodes.get(nodeId)
  if (node?.kind !== "program") return null
  const f = programFactsOf(nodeId)
  const period = f && factPeriod(f)
  // 芸人側の記載が「出演中」のままでも、番組側の期間で終わっていれば過去の出演とする
  const ended = !!period && !isOngoing(period)
  const links = linkInfos(graph, edgeIndex, nodeId).map((link) => {
    const l =
      ended && link.label === "出演中" ? { ...link, label: "過去に出演" } : link
    const note = programDump.nodes[l.other]?.items.find(
      (p) => p.title === node.label
    )?.note
    return note ? { ...l, period: note } : l
  })
  const facts: [string, string][] = [
    ["放送局", f?.stations.join("、") ?? ""],
    ["放送期間", period ?? ""],
    ["ジャンル", f?.genres.join("、") ?? ""],
    ["前番組", f?.previous ?? ""],
    ["後番組", f?.next ?? ""],
    ["登録芸人の出演", `${links.length}組`],
  ]
  return {
    id: nodeId,
    name: node.label,
    reading: "テレビ番組（Wikipedia記載・未照合）",
    aliases: otherTitles.get(node.label) ?? [],
    status: null,
    biography: programDescription(node.label, links, f),
    finals: null,
    facts: facts.filter(([, v]) => v),
    links,
    results: [],
    sources: [],
  }
}

// 賞レースの開催（大会×年）ごとの詳細。決勝出場を順位順に並べる
const raceInfo = (nodeId: string): NodeInfo | null => {
  const parsed = parseRaceId(nodeId)
  if (!parsed) return null
  const { competition, year } = parsed
  const finals = db.competitionResults
    .filter(
      (r) =>
        r.stage === "決勝" &&
        r.competition_name === competition &&
        r.year === year
    )
    .toSorted((a, b) => (a.rank ?? 999) - (b.rank ?? 999))
  const sourceIds = new Set(finals.flatMap((r) => r.source_ids))
  return {
    id: nodeId,
    name: `${competition} ${year} 決勝`,
    reading: "賞レースの決勝",
    aliases: [],
    status: null,
    finals: null,
    facts: [
      ["大会", competition],
      ["年", String(year)],
      ["決勝出場", `${finals.length}組`],
    ],
    links: finals.map((r) => ({
      edgeId: `cx:${r.id}`,
      kind: "competition" as const,
      other: r.entrant_id,
      otherName: graph.nodes.get(r.entrant_id)?.label ?? r.entrant_id,
      label: rankLabel(r.rank) || "決勝進出",
      derived: true,
      confidence: "high" as const,
      rel: null,
    })),
    results: [],
    sources: sourceInfos(sourceIds),
  }
}

// 開催の決勝以外の段階（準々決勝・準決勝・敗者復活戦）に進んだ組。決勝進出組は除き、先の段階から並べる。
// 開催ページから決勝に届かなかった芸人へもリンクを張るため
const RACE_STAGES = ["敗者復活戦", "準決勝", "準々決勝"]
export const raceStagesOf = (competition: string, year: number) => {
  const rs = db.competitionResults.filter(
    (r) => r.competition_name === competition && r.year === year
  )
  const finalists = new Set(
    rs.filter((r) => r.stage === "決勝").map((r) => r.entrant_id)
  )
  return RACE_STAGES.flatMap((stage) => {
    const entrants = [
      ...new Set(
        rs
          .filter((r) => r.stage === stage && !finalists.has(r.entrant_id))
          .map((r) => r.entrant_id)
      ),
    ]
      .filter((id) => graph.nodes.has(id))
      .map((id) => ({
        id,
        name: graph.nodes.get(id)!.label,
        photo: graph.nodes.get(id)!.photo,
      }))
    return entrants.length ? [{ stage, entrants }] : []
  })
}

// 開催ノードのID一覧（詳細JSONに含めるため）
export const raceIds = [
  ...new Set(
    db.competitionResults
      .filter((r) => r.stage === "決勝")
      .map((r) => raceId(r.competition_name, r.year))
  ),
]

// 公式の趣味・特技に残っている HTML の文字参照を戻す
const ENTITIES: Record<string, string> = {
  "&#x27;": "'",
  "&#39;": "'",
  "&quot;": '"',
  "&lt;": "<",
  "&gt;": ">",
  "&amp;": "&",
}
const unescape = (xs: string[]) =>
  xs.map((x) => x.replace(/&(?:#x27|#39|quot|lt|gt|amp);/g, (e) => ENTITIES[e]))

// 吉本公式プロフィールの詳細項目（身長・趣味など）。出典 id から引く
const yoshimotoProfiles = new Map<string, YoshimotoProfile>(
  (yoshimoto as YoshimotoDump).talents.flatMap((t) =>
    t.profile
      ? [
          [
            `yoshimoto:${t.id}`,
            {
              ...t.profile,
              hobbies: unescape(t.profile.hobbies ?? []),
              skills: unescape(t.profile.skills ?? []),
            },
          ] as [string, YoshimotoProfile],
        ]
      : []
  )
)
const yoshimotoProfileOf = (sourceIds: string[]) =>
  sourceIds.map((s) => yoshimotoProfiles.get(s)).find(Boolean)
// 公式プロフィールの趣味・特技。載っていなければ null
export const hobbiesOf = (p: { source_ids: string[] }) => {
  const y = yoshimotoProfileOf(p.source_ids)
  return y ? { hobbies: y.hobbies ?? [], skills: y.skills ?? [] } : null
}
// 吉本公式プロフィールの区分（芸人・落語家・新喜劇など）
const yoshimotoCategories = new Map(
  (yoshimoto as YoshimotoDump).talents.map((t) => [
    `yoshimoto:${t.id}`,
    t.categories,
  ])
)
// 芸の種類。geiIds は本人・その組に直接付いた分、geiOf は所属する組の分も含む
const gei = geiIndex(db, {
  wiki: geiWiki as GeiWikiDump,
  manual: manualGei,
  wins: smallRaceGei,
  exclude: excludedGei,
  official: (e) => ({
    skills: hobbiesOf(e)?.skills ?? [],
    categories: e.source_ids.flatMap((s) => yoshimotoCategories.get(s) ?? []),
  }),
})
export const ownGeiOf = (nodeId: string) => gei.get(nodeId) ?? []
export const geiOf = geiOfNode(db, gei)
// 公式プロフィールの身長（cm）。載っていなければ null
export const heightOf = (p: { source_ids: string[] }) =>
  yoshimotoProfileOf(p.source_ids)?.height ?? null

// 公式プロフィールの血液型（A・B・O・AB）。載っていなければ null
export const bloodOf = (p: { source_ids: string[] }) =>
  yoshimotoProfileOf(p.source_ids)?.blood ?? null

// 1ページの生成でメタデータ・構造化データ・本文から同じノードを続けて引くので、直近の分だけ使い回す
const NODE_INFO_CACHE = 64
const nodeInfoCache = new Map<string, NodeInfo | null>()
export const nodeInfo = (nodeId: string): NodeInfo | null => {
  const hit = nodeInfoCache.get(nodeId)
  if (hit !== undefined) return hit
  const info = buildNodeInfo(nodeId)
  if (nodeInfoCache.size >= NODE_INFO_CACHE)
    nodeInfoCache.delete(nodeInfoCache.keys().next().value!)
  nodeInfoCache.set(nodeId, info)
  return info
}

const buildNodeInfo = (nodeId: string): NodeInfo | null => {
  const [kind, id] = nodeId.split(":")
  if (kind === "t") return termInfo(graph, edgeIndex, nodeId)
  if (kind === "v") return programInfo(nodeId)
  if (kind === "x") return raceInfo(nodeId)
  const person = kind === "p" ? personById.get(id) : undefined
  const group = kind === "g" ? groupById.get(id) : undefined
  const e = person ?? group
  if (!e) return null
  const channels = youtubeOf(e.source_ids)
  const xAccounts = xOf(e.source_ids, !!person)

  const links = linkInfos(graph, edgeIndex, nodeId).map((l) => {
    const m = membershipById.get(l.edgeId)
    if (m && (m.start_date || m.end_date))
      return { ...l, period: `${m.start_date ?? "?"}〜${m.end_date ?? ""}` }
    const r = l.edgeId.startsWith("r:") ? relById.get(l.edgeId.slice(2)) : null
    return r
      ? {
          ...l,
          rel: {
            description: r.description,
            start_date: r.start_date,
            end_date: r.end_date,
            last_verified_at: r.last_verified_at,
            evidence_type: r.evidence_type,
          },
        }
      : l
  })
  const results = resultsOf(nodeId)
  const sourceIds = new Set([
    ...e.source_ids,
    ...links.flatMap((l) =>
      l.rel ? (relById.get(l.edgeId.slice(2))?.source_ids ?? []) : []
    ),
    ...results.flatMap((r) => r.source_ids),
  ])
  const official = yoshimotoProfileOf(e.source_ids)
  // 身長・趣味などは個人の項目。グループページには載らない
  const yp = person ? official : undefined
  // 公式の出身地（「大阪府 寝屋川市」）が登録済みの都道府県と合うときは市区町村まで出す
  const birthplace =
    person?.birthplace && yp?.birthplace?.startsWith(person.birthplace)
      ? yp.birthplace
      : person?.birthplace
  const facts: [string, string | null | undefined][] = [
    [
      "種別",
      person
        ? "個人"
        : { combi: "コンビ", trio: "トリオ", unit: "ユニット" }[
            group!.group_type
          ],
    ],
    ["所属事務所", agencyName(e.agency_id)],
    ["活動状況", e.activity_status && STATUS_LABEL[e.activity_status]],
    ["デビュー", person?.debut_date],
    ["生年月日", person?.birth_date],
    ["出身地", birthplace],
    ["身長", yp?.height && `${yp.height}cm`],
    ["体重", yp?.weight && `${yp.weight}kg`],
    ["血液型", yp?.blood && `${yp.blood}型`],
    ["趣味", yp?.hobbies?.join("、")],
    ["特技", yp?.skills?.join("、")],
    [
      "養成所",
      person?.training_school &&
        `${person.training_school}${person.training_school_term ? ` ${person.training_school_term}期` : ""}`,
    ],
    ["結成", group?.formation_date],
    ["解散", group?.dissolution_date],
    ["経歴", person?.career_note],
  ]
  const kindLabel = facts[0][1]
  const agency = agencyName(e.agency_id)
  const finals = results.filter((r) => r.stage === "決勝")
  const best = finals
    .filter((r) => r.rank)
    .toSorted((a, b) => a.rank! - b.rank!)[0]
  // biography が未登録のときに登録データから組み立てる紹介文（関係は relationSummary）
  const summary = [
    `${e.name}は、${agency ? `${agency}所属の` : ""}お笑い${person ? "芸人" : kindLabel}。`,
    // 「大阪府出身、1990年1月1日生まれ。」
    person &&
      (person.birthplace || person.birth_date) &&
      `${[
        person.birthplace && `${person.birthplace}出身`,
        person.birth_date && `${jaDate(person.birth_date)}生まれ`,
      ]
        .filter(Boolean)
        .join("、")}。`,
    person?.training_school &&
      `${person.training_school}${person.training_school_term ? `${person.training_school_term}期` : ""}出身。`,
    person?.debut_date && `${jaDate(person.debut_date)}デビュー。`,
    group?.formation_date && `${jaDate(group.formation_date)}結成。`,
    group?.dissolution_date && `${jaDate(group.dissolution_date)}解散。`,
    finals.length > 0 &&
      `賞レース決勝に${finals.length}回進出${best ? `（最高成績は${best.year}年${best.competition_name}${rankLabel(best.rank)}）` : ""}。`,
  ]
    .filter(Boolean)
    .join("")
  // 関係者名（コンビ名・メンバー・相方）が見出しにあれば本人の記事とみなす
  const related = links
    .filter((l) => /^[pg]:/.test(l.other))
    .map((l) => l.otherName)
  const fetchedNews = newsOf(nodeId)
  const news = fetchedNews && {
    ...fetchedNews,
    items: relevantNews(fetchedNews.items, e.name, related),
  }

  return {
    id: nodeId,
    name: e.name,
    reading: e.reading,
    aliases: e.aliases,
    photo_url: e.photo_url,
    photo_credit: photoCreditOf(fallbackPhotos, nodeId, e.photo_url),
    status: e.activity_status && STATUS_LABEL[e.activity_status],
    biography: person?.biography ?? summary,
    birth_date:
      e.activity_status !== "deceased" &&
      /^\d{4}-\d{2}-\d{2}$/.test(person?.birth_date ?? "")
        ? person!.birth_date
        : null,
    career: careerOf(
      person?.debut_date ?? group?.formation_date ?? null,
      group?.dissolution_date ?? null,
      person ? "デビュー" : "結成"
    ),
    // 決勝の記録が無ければ数字の枠は出さない（予選だけの組で「決勝0回」と見せない）
    finals: finals.length
      ? {
          count: finals.length,
          best:
            results
              .flatMap((r) => (r.rank ? [r.rank] : []))
              .sort((a, b) => a - b)[0] ?? null,
        }
      : null,
    facts: facts.filter((f): f is [string, string] => !!f[1]),
    gei: geiOf(nodeId).map((g) => g.slug),
    officialLinks: official?.links.length
      ? { fetched_at: official.fetched_at, items: official.links }
      : undefined,
    agencyId: e.agency_id,
    profileChecked:
      e.source_ids
        .map((sid) => sourceById.get(sid)?.checked_at)
        .filter((d): d is string => !!d)
        .toSorted()
        .at(-1) ?? null,
    links,
    // 同じ大会・年・名義では一番先まで進んだ段階だけ（予選の各回戦を並べない）
    results: results
      .filter(
        (r) =>
          !results.some(
            (x) =>
              x.competition_name === r.competition_name &&
              x.year === r.year &&
              x.entrant_id === r.entrant_id &&
              stageRank(x.stage) > stageRank(r.stage)
          )
      )
      .map((r) => ({
        year: r.year,
        competition: r.competition_name,
        stage: r.stage,
        rank: r.rank,
        via:
          r.entrant_id !== nodeId
            ? (graph.nodes.get(r.entrant_id)?.label ?? null)
            : null,
        raceId: r.stage === "決勝" ? raceId(r.competition_name, r.year) : null,
      })),
    sources: sourceInfos(sourceIds),
    ...(channels.length && {
      youtube: { fetched_at: youtube.fetched_at, channels },
    }),
    ...(xAccounts.length && {
      x: { fetched_at: xDump.fetched_at, accounts: xAccounts },
    }),
    ...(livesOf(nodeId).length && {
      lives: {
        fetched_at: livesDump.fetched_at,
        items: livesOf(nodeId),
        venuePages: Object.fromEntries(
          livesOf(nodeId).flatMap((l) =>
            l.venue && venueSlugOf.has(l.venue)
              ? [[l.venue, venueSlugOf.get(l.venue)!]]
              : []
          )
        ),
      },
    }),
    ...(news?.items.length && { news }),
    ...(e.history?.length && { history: e.history }),
    ...(nodeId in programDump.nodes && {
      programs: {
        fetched_at: programDump.fetched_at,
        page: programDump.nodes[nodeId].page,
        items: programDump.nodes[nodeId].items.map((p) => ({
          ...p,
          hasPage: graph.nodes.has(programId(p.title)),
        })),
      },
    }),
  }
}

// 情報の少ないページ。Search Console で「クロール済み - インデックス未登録」に
// なったページの大半がこれに当たるので、サイトマップや事務所ページの一覧から外す。
// 番組はそのまま noindex にする。芸人・グループの noindex は isNoindex で決める
// （検索流入のあるページがあるため）
// - 番組: 出演の登録が2組だけで、番組記事から局・放送時期・出演者などの事実も取れていないもの。
//   同じ人が重複登録されていることがあるので、組数は元の記事の数で数える
// - 芸人・グループ: M-1 エントリー一覧から取り込んだだけのような、名前・事務所・
//   コンビのメンバー構成と予選序盤の結果しか無いもの。関係はコンビの所属だけ、
//   プロフィール項目は種別・事務所・結成・活動状況だけ、賞レースは M-1 の
//   2回戦以下だけ（3回戦に出ていれば載せる）で、ライブ・SNS の情報も無い
const MIN_PROGRAM_CAST = 3
// 出身地は M-1 公式・Wikipedia から一括で補ったもので、それだけでは情報量に数えない
const LIGHT_FACTS = new Set([
  "種別",
  "所属事務所",
  "結成",
  "活動状況",
  "出身地",
])
const EARLY_STAGES = new Set(["1回戦", "2回戦"])
const thinCache = new Map<string, boolean>()
export const isThin = (nodeId: string) => {
  if (nodeId.startsWith("v:")) {
    const pages = new Set(
      (edgeIndex.get(nodeId) ?? []).map(
        (e) => programDump.nodes[e.source]?.page
      )
    )
    const facts = programFactsOf(nodeId)
    return pages.size < (facts && hasSubstance(facts) ? 2 : MIN_PROGRAM_CAST)
  }
  if (!/^[pg]:/.test(nodeId)) return false
  const cached = thinCache.get(nodeId)
  if (cached !== undefined) return cached
  const info = nodeInfo(nodeId)
  const thin =
    !!info &&
    info.links.every((l) => l.kind === "member") &&
    // 事務所公式・M-1 公式から一括で補った生年月日は、それだけでは情報量に数えない
    info.facts.every(
      ([k]) =>
        LIGHT_FACTS.has(k) || (k === "生年月日" && filledBirths.has(nodeId))
    ) &&
    info.results.every((r) => EARLY_STAGES.has(r.stage)) &&
    !info.lives?.items.length &&
    !info.youtube?.channels.length &&
    !info.x?.accounts.length
  thinCache.set(nodeId, thin)
  return thin
}

// noindex にする芸人・グループのページ。isThin（サイトマップ・一覧から外す）より狭く、
// 芸人・コンビとのつながりが1つも無く、名前と事務所くらいしか載っていないものだけ。
// isThin の芸人・コンビにも「水質 芸人」「木本沖縄」のように検索され、検索結果に
// 出ているページがある（Search Console 2026年11月）。メンバー・相方は
// 「この芸人は誰か」への答えになるので、つながりがあるページは検索に残す
export const isNoindex = (nodeId: string) => {
  if (!/^[pg]:/.test(nodeId)) return isThin(nodeId)
  return (
    isThin(nodeId) &&
    !(edgeIndex.get(nodeId) ?? []).some((e) =>
      /^[pg]:/.test(e.source === nodeId ? e.target : e.source)
    )
  )
}

// 事務所ページの一覧に載せる芸人・コンビ。isThin のものまで並べると吉本興業では
// 1万件を超える名前だけのページになり、検索エンジンにインデックスされないため
export const agencyListed = (agencyId: string) => ({
  groups: db.groups.filter(
    (g) => g.agency_id === agencyId && !isThin(`g:${g.id}`)
  ),
  people: db.people.filter(
    (p) => p.agency_id === agencyId && !isThin(`p:${p.id}`)
  ),
})
// 一覧に載る芸人・コンビがこれ未満の事務所ページには、isThin のものも含めて全員を並べる
const AGENCY_MIN_LISTED = 5
export const agencyEnoughListed = (agencyId: string) => {
  const { groups, people } = agencyListed(agencyId)
  return groups.length + people.length >= AGENCY_MIN_LISTED
}
// 事務所ごとの組数。活動中のコンビ・グループと、そのメンバーではない芸人（ピン）を
// それぞれ1組と数える
const agencyActs = new Map<string, number>()
for (const x of [
  ...db.groups.filter((g) => !g.dissolution_date),
  ...db.people.filter(
    (p) =>
      !(groupsOfPerson.get(p.id) ?? []).some((m) => {
        const g = groupById.get(m.group_id)
        return (
          m.status === "current" &&
          g?.agency_id === p.agency_id &&
          !g?.dissolution_date
        )
      })
  ),
])
  if (x.agency_id)
    agencyActs.set(x.agency_id, (agencyActs.get(x.agency_id) ?? 0) + 1)

// 2組以上が所属する事務所ページを検索に出す。1組以下は noindex にする
const AGENCY_MIN_ACTS = 2
export const agencyIndexable = (agencyId: string) =>
  (agencyActs.get(agencyId) ?? 0) >= AGENCY_MIN_ACTS

// 番組ページを持つ番組（2組以上が出演）
export const programIds = [...graph.nodes.values()]
  .filter((n) => n.kind === "program")
  .map((n) => n.id)
