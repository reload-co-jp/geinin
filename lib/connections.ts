// 芸人ページの「関係のある芸人」と「つながりの要約」（サーバー側の静的生成専用）。
// 推薦はすべて登録データの関係（コンビ在籍・師弟・賞レースの記録・事務所）から
// ルールで決める。関係の種類ごとに別の枠に分け、一律のスコアで混ぜない
import {
  agencyName,
  db,
  edgeIndex,
  graph,
  groupById,
  groupsOfPerson,
  resultsOf,
  membersOfGroup,
  personById,
} from "@/lib/db"
import { hasPage, nodeHref, raceId, rankLabel, type GNode } from "@/lib/graph"
import { verifyState } from "@/lib/node-info"
import { pop, type Recommendation } from "@/lib/related"
import type { CompetitionResult, Group } from "@/lib/types"

// GA4 の relationship_type にもそのまま使う
export type RelationType =
  | "partner"
  | "master"
  | "rival"
  | "agency_finalist"
  | "nsc_doki"
  | "debut_doki"
  | "agency"
  | "prelim"
  | "near"
  | "live"
  | "age"

export type RelatedCategory = {
  type: RelationType
  title: string
  items: Recommendation[]
  // 枠に収まらないときの一覧ページ
  more?: { href: string; label: string }
}

// 各枠の表示数（指示: 3〜5人程度）
export const CATEGORY_SHOWN = 5

const GROUP_TYPE: Record<Group["group_type"], string> = {
  combi: "コンビ",
  trio: "トリオ",
  unit: "ユニット",
}
// 大人数のユニットは「同じグループ」というだけでは関係が薄いので相方の枠に入れない
const UNIT_LIMIT = 6

const year4 = (d: string | null | undefined) =>
  d && /^\d{4}/.test(d) ? Number(d.slice(0, 4)) : null

const rec = (n: GNode, reason: string): Recommendation => ({
  id: n.id,
  name: n.label,
  photo: n.photo,
  reason,
})

// 本人が出場名義に使ったノード（本人と、在籍したことのあるコンビ・グループ）
const entrantsOf = (nodeId: string) => [
  nodeId,
  ...(nodeId.startsWith("p:")
    ? (groupsOfPerson.get(nodeId.slice(2)) ?? []).map((m) => `g:${m.group_id}`)
    : []),
]

// 相方・元相方・同じグループのメンバー。現在の在籍と過去の在籍を分けて言う
const partnersOf = (personId: string): Recommendation[] => {
  const out: { r: Recommendation; order: number }[] = []
  for (const m of groupsOfPerson.get(personId) ?? []) {
    const g = groupById.get(m.group_id)
    if (!g) continue
    const members = membersOfGroup.get(g.id) ?? []
    if (g.group_type === "unit" && members.length > UNIT_LIMIT) continue
    const dissolved = year4(g.dissolution_date)
    const groupEnded = !!g.dissolution_date || g.activity_status === "disbanded"
    for (const x of members) {
      if (x.person_id === personId) continue
      const n = graph.nodes.get(`p:${x.person_id}`)
      if (!n) continue
      const ended = groupEnded || m.status === "former" || x.status === "former"
      const type = GROUP_TYPE[g.group_type]
      const reason =
        g.group_type === "combi"
          ? ended
            ? `元相方（${g.name}${dissolved ? `・${dissolved}年解散` : ""}）`
            : `相方（${g.name}）`
          : ended
            ? `元${type}「${g.name}」のメンバー`
            : `${type}「${g.name}」のメンバー`
      out.push({
        r: rec(n, reason),
        // 現在のコンビ → 現在のトリオ・ユニット → 過去の順
        order: (ended ? 10 : 0) + (g.group_type === "combi" ? 0 : 1),
      })
    }
  }
  return out
    .toSorted((a, b) => a.order - b.order || pop(b.r.id) - pop(a.r.id))
    .map((x) => x.r)
}

const relById = new Map(db.relationships.map((r) => [r.id, r]))
// 出典未照合で確度の低い関係は「推定」と明記する
const relNote = (refId: string | null) => {
  const r = refId ? relById.get(refId) : undefined
  return r && verifyState(r.confidence, r.last_verified_at) === "推定"
    ? "・推定"
    : ""
}

// 師匠・弟子（向きは master の source=師匠 / target=弟子）と、同じ師匠の兄弟弟子
const mastersOf = (nodeId: string): Recommendation[] => {
  const edges = (edgeIndex.get(nodeId) ?? []).filter((e) => e.kind === "master")
  const masters = edges.filter((e) => e.target === nodeId)
  const disciples = edges.filter((e) => e.source === nodeId)
  const out: Recommendation[] = []
  for (const e of masters) {
    const n = graph.nodes.get(e.source)
    if (n) out.push(rec(n, `師匠にあたる芸人${relNote(e.refId)}`))
  }
  for (const e of disciples.toSorted((a, b) => pop(b.target) - pop(a.target))) {
    const n = graph.nodes.get(e.target)
    if (n) out.push(rec(n, `弟子にあたる芸人${relNote(e.refId)}`))
  }
  for (const e of masters) {
    const master = graph.nodes.get(e.source)
    if (!master) continue
    const fellows = (edgeIndex.get(e.source) ?? [])
      .filter(
        (x) =>
          x.kind === "master" && x.source === e.source && x.target !== nodeId
      )
      .toSorted((a, b) => pop(b.target) - pop(a.target))
    for (const x of fellows) {
      const n = graph.nodes.get(x.target)
      if (n)
        out.push(
          rec(
            n,
            `兄弟弟子（師匠: ${master.label}）${relNote(e.refId) || relNote(x.refId)}`
          )
        )
    }
  }
  return out
}

const finalsByRace = Map.groupBy(
  db.competitionResults.filter((r) => r.stage === "決勝"),
  (r) => `${r.competition_name} ${r.year}`
)
const semisByRace = Map.groupBy(
  db.competitionResults.filter((r) => r.stage === "準決勝"),
  (r) => `${r.competition_name} ${r.year}`
)
const resultsByEntrant = Map.groupBy(db.competitionResults, (r) => r.entrant_id)

type Rival = {
  id: string
  // 同じ決勝（または準決勝）に出た開催
  races: { competition: string; year: number; rank: number | null }[]
}

// 同じ開催の同じ段階に出た相手。本人・所属コンビ（過去含む）どうしは除く
const coEntrants = (nodeId: string, stage: "決勝" | "準決勝"): Rival[] => {
  const mine = new Set(entrantsOf(nodeId))
  const index = stage === "決勝" ? finalsByRace : semisByRace
  const byId = new Map<string, Rival>()
  const seenRace = new Set<string>()
  for (const r of resultsOf(nodeId)) {
    if (r.stage !== stage) continue
    const key = `${r.competition_name} ${r.year}`
    // 本人とコンビが同じ年の同じ大会に出ていても1回と数える
    if (seenRace.has(key)) continue
    seenRace.add(key)
    for (const o of index.get(key) ?? []) {
      if (mine.has(o.entrant_id) || !graph.nodes.has(o.entrant_id)) continue
      const cur = byId.get(o.entrant_id) ?? { id: o.entrant_id, races: [] }
      cur.races.push({
        competition: r.competition_name,
        year: r.year,
        rank: o.rank,
      })
      byId.set(o.entrant_id, cur)
    }
  }
  return [...byId.values()]
}

const bestRank = (rv: Rival) => Math.min(...rv.races.map((r) => r.rank ?? 99))

const rivalReason = (rv: Rival, stage: "決勝" | "準決勝") => {
  const rs = rv.races.toSorted((a, b) => a.year - b.year)
  const comps = [...new Set(rs.map((r) => r.competition))]
  if (rs.length > 1)
    return comps.length === 1
      ? `${comps[0]}の${stage}で${rs.length}回競演（${rs.map((r) => r.year).join("・")}）`
      : `賞レースの${stage}で${rs.length}回競演（${rs.map((r) => `${r.competition}${r.year}`).join("・")}）`
  const r = rs[0]
  return `${r.competition}${r.year}の${stage}進出者${stage === "決勝" && r.rank ? `（${rankLabel(r.rank)}）` : ""}`
}

// 賞レースのライバル。同じ決勝に複数回出た相手 → 上位成績の相手 → 人気の順。
// 決勝で競った相手が少ないときだけ準決勝の競演者で補う
const rivalsOf = (nodeId: string) => {
  const finals = coEntrants(nodeId, "決勝").toSorted(
    (a, b) =>
      b.races.length - a.races.length ||
      bestRank(a) - bestRank(b) ||
      pop(b.id) - pop(a.id)
  )
  const semis =
    finals.length >= CATEGORY_SHOWN
      ? []
      : coEntrants(nodeId, "準決勝")
          .filter((s) => !finals.some((f) => f.id === s.id))
          .toSorted(
            (a, b) => b.races.length - a.races.length || pop(b.id) - pop(a.id)
          )
  return {
    finals,
    items: [
      ...finals.map((rv) =>
        rec(graph.nodes.get(rv.id)!, rivalReason(rv, "決勝"))
      ),
      ...semis.map((rv) =>
        rec(graph.nodes.get(rv.id)!, rivalReason(rv, "準決勝"))
      ),
    ],
  }
}

// 一番良い決勝の成績（「M-1グランプリ2019 優勝」など）
const bestFinal = (ids: string[]): CompetitionResult | null =>
  ids
    .flatMap((id) => resultsByEntrant.get(id) ?? [])
    .filter((r) => r.stage === "決勝")
    .toSorted(
      (a, b) => (a.rank ?? 99) - (b.rank ?? 99) || b.year - a.year
    )[0] ?? null

const startYearOf = (n: GNode) => {
  if (n.year) return n.year
  if (n.kind !== "person") return null
  const ys = (groupsOfPerson.get(n.id.slice(2)) ?? []).flatMap(
    (m) => graph.nodes.get(`g:${m.group_id}`)?.year ?? []
  )
  return ys.length ? Math.min(...ys) : null
}

// 事務所ごとの、賞レース決勝に出たことのある芸人・コンビ。
// コンビとして出た記録はコンビだけに数え、メンバー個人を重ねて出さない
const agencyFinalists = Map.groupBy(
  [...graph.nodes.values()].filter(
    (n) =>
      (n.kind === "person" || n.kind === "group") &&
      n.agencyId &&
      bestFinal([n.id])
  ),
  (n) => n.agencyId!
)

// 並びは事務所と活動開始年だけで決まるので使い回す
const finalistsRanked = new Map<string, Recommendation[]>()

// 同じ事務所の芸人のうち、決勝経験のある人を活動開始の近い順に（同じ事務所だけで大量に出さない）
const agencyFinalistsOf = (nodeId: string): Recommendation[] => {
  const self = graph.nodes.get(nodeId)
  if (!self?.agencyId) return []
  const agency = agencyName(self.agencyId)
  const y = startYearOf(self)
  const key = `${self.agencyId}:${y}`
  const cached = finalistsRanked.get(key)
  if (cached) return cached.filter((r) => r.id !== nodeId)
  const ranked = (agencyFinalists.get(self.agencyId) ?? [])
    .map((n) => ({ n, y: startYearOf(n), best: bestFinal([n.id])! }))
    .toSorted(
      (a, b) =>
        (y === null
          ? 0
          : Math.abs((a.y ?? 9999) - y) - Math.abs((b.y ?? 9999) - y)) ||
        (a.best.rank ?? 99) - (b.best.rank ?? 99) ||
        pop(b.n.id) - pop(a.n.id)
    )
    .map(({ n, best }) =>
      rec(
        n,
        `同じ${agency}・${best.competition_name}${best.year} ${rankLabel(best.rank) || "決勝進出"}`
      )
    )
  finalistsRanked.set(key, ranked)
  return ranked.filter((r) => r.id !== nodeId)
}

// 「この芸人と関係のある芸人」の枠。優先順位（相方 → 師弟 → 賞レース → 事務所）の順に取り、
// 先の枠に出た人は後の枠に出さない。芸人ページ専用
export const relatedPeople = (nodeId: string): RelatedCategory[] => {
  if (!nodeId.startsWith("p:")) return []
  const personId = nodeId.slice(2)
  const seen = new Set(entrantsOf(nodeId))
  const take = (xs: Recommendation[]) => {
    const out: Recommendation[] = []
    for (const x of xs) {
      if (seen.has(x.id)) continue
      if (out.length >= CATEGORY_SHOWN) return { out, rest: true }
      seen.add(x.id)
      out.push(x)
    }
    return { out, rest: false }
  }
  const self = graph.nodes.get(nodeId)
  const cats: RelatedCategory[] = []
  const partners = take(partnersOf(personId))
  if (partners.out.length)
    cats.push({
      type: "partner",
      title: "コンビ・グループの相方",
      items: partners.out,
    })
  const masters = take(mastersOf(nodeId))
  if (masters.out.length)
    cats.push({
      type: "master",
      title: "師匠・弟子・兄弟弟子",
      items: masters.out,
      ...(masters.rest && {
        more: { href: "/shitei/", label: "師弟関係の系譜をすべて見る" },
      }),
    })
  const rivals = rivalsOf(nodeId)
  const rivalItems = take(rivals.items)
  // 一番最近に競った決勝のページへ（出場者の一覧がある）
  const lastFinal = rivals.finals
    .flatMap((f) => f.races)
    .toSorted((a, b) => b.year - a.year)[0]
  const lastFinalId = lastFinal && raceId(lastFinal.competition, lastFinal.year)
  if (rivalItems.out.length)
    cats.push({
      type: "rival",
      title: "賞レースで競った芸人",
      items: rivalItems.out,
      ...(rivalItems.rest &&
        lastFinalId &&
        hasPage(lastFinalId) && {
          more: {
            href: nodeHref(lastFinalId),
            label: `${lastFinal.competition}${lastFinal.year}の決勝進出者をすべて見る`,
          },
        }),
    })
  const finalists = take(agencyFinalistsOf(nodeId))
  if (finalists.out.length && self?.agencyId)
    cats.push({
      type: "agency_finalist",
      title: `${agencyName(self.agencyId)}の賞レース決勝経験者`,
      items: finalists.out,
      ...(finalists.rest && {
        more: {
          href: `/agencies/${self.agencyId}/`,
          label: `${agencyName(self.agencyId)}所属の芸人をすべて見る`,
        },
      }),
    })
  return cats
}

// 「この芸人のつながり」の1項目。href はページ内の節（#…）か一覧ページ
export type SummaryItem = {
  type: string
  label: string
  value: number | string
  unit?: string
  href: string
  // 推定を含むときの注記
  note?: string
}

// 芸人ページの関係性の要約。登録データにある項目だけを数える。
// 同期は養成所の期とデビュー年を分け、件数はリンク先の一覧と同じ数え方にする
export const connectionSummary = (
  nodeId: string,
  opts: {
    // 養成所の同じ期（本人を含む人数）と一覧ページ
    term?: { label: string; href: string; count: number }
    // 同期ページ（デビュー年ごと）の年・人数（本人を含む）・推定かどうか
    debut?: { year: number; count: number; estimated: boolean }
    rivals?: number
  } = {}
): SummaryItem[] => {
  if (!nodeId.startsWith("p:")) return []
  const personId = nodeId.slice(2)
  const p = personById.get(personId)
  if (!p) return []
  const items: SummaryItem[] = []
  for (const m of groupsOfPerson.get(personId) ?? []) {
    const g = groupById.get(m.group_id)
    if (!g || m.status !== "current" || g.dissolution_date) continue
    items.push({
      type: "current_group",
      label: `現在の${GROUP_TYPE[g.group_type]}`,
      value: g.name,
      href: nodeHref(`g:${g.id}`),
    })
  }
  const pastGroups = (groupsOfPerson.get(personId) ?? []).filter((m) => {
    const g = groupById.get(m.group_id)
    return g && (m.status === "former" || g.dissolution_date)
  }).length
  if (pastGroups)
    items.push({
      type: "former_group",
      label: "過去のコンビ・グループ",
      value: pastGroups,
      unit: "組",
      href: "#groups",
    })
  if (opts.term && opts.term.count > 1)
    items.push({
      type: "nsc_doki",
      label: `${opts.term.label}の同期`,
      value: opts.term.count - 1,
      unit: "人",
      href: opts.term.href,
    })
  if (opts.debut && opts.debut.count > 1)
    items.push({
      type: "debut_doki",
      label: `${opts.debut.year}年デビューの同期`,
      value: opts.debut.count - 1,
      unit: "人",
      href: `/doki/${opts.debut.year}/`,
      ...(opts.debut.estimated && { note: "デビュー年は推定" }),
    })
  const masterEdges = (edgeIndex.get(nodeId) ?? []).filter(
    (e) => e.kind === "master"
  )
  for (const [type, label, es] of [
    ["master", "師匠", masterEdges.filter((e) => e.target === nodeId)],
    ["disciple", "弟子", masterEdges.filter((e) => e.source === nodeId)],
  ] as const) {
    if (!es.length) continue
    const estimated = es.filter((e) => relNote(e.refId)).length
    items.push({
      type,
      label,
      value: es.length,
      unit: "人",
      href: "#shitei",
      ...(estimated && { note: `うち推定${estimated}人` }),
    })
  }
  const results = resultsOf(nodeId)
  const races = new Set(results.map((r) => `${r.competition_name} ${r.year}`))
  const finals = new Set(
    results
      .filter((r) => r.stage === "決勝")
      .map((r) => `${r.competition_name} ${r.year}`)
  )
  const wins = new Set(
    results
      .filter((r) => r.stage === "決勝" && r.rank === 1)
      .map((r) => `${r.competition_name} ${r.year}`)
  )
  if (races.size)
    items.push({
      type: "race",
      label: "賞レース出場",
      value: races.size,
      unit: "大会",
      href: "#races",
    })
  if (finals.size)
    items.push({
      type: "final",
      label: "決勝進出",
      value: finals.size,
      unit: "回",
      href: "#races",
    })
  if (wins.size)
    items.push({
      type: "win",
      label: "優勝",
      value: wins.size,
      unit: "回",
      href: "#races",
    })
  if (opts.rivals)
    items.push({
      type: "rival",
      label: "決勝で競った芸人",
      value: opts.rivals,
      unit: "組",
      href: "#related",
    })
  return items
}

// 決勝で競った相手の数（要約用。推薦の枠と同じ数え方）
export const rivalCount = (nodeId: string) => coEntrants(nodeId, "決勝").length
