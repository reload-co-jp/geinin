import { prefectureOf } from "@/lib/prefectures"
import type { CompetitionResult, Db, Group, Person } from "@/lib/types"

// M-1グランプリ公式サイトから集めた、結成年（scripts/import-m1-formation.mjs）と予選の結果を統合する

export const M1 = "M-1グランプリ"

// コンビ番号ページの URL → 一覧に載っていた名前と結成年
export type M1FormationDump = {
  fetched_at: string | null
  year: number
  formed: Record<string, number | { name: string; year: number }>
}

// 予選の進出記録。stage はその回戦に出場（＝前の回戦を通過）したことを表す
export type M1Prelim = {
  year: number
  stage: PrelimStage
  url: string // コンビ番号ページ
  name: string
  date: string | null // YYYY-MM-DD
  venue: string | null
  source_url: string // 結果が載っているページ
}
export type M1PrelimsDump = {
  fetched_at: string | null
  history_fetched?: string[]
  results: M1Prelim[]
}

// 準決勝は data/db.ts に手入力の記録もあり、同じ年・組なら重ねない
export const PRELIM_STAGES = [
  "1回戦",
  "2回戦",
  "3回戦",
  "準々決勝",
  "準決勝",
] as const
export type PrelimStage = (typeof PRELIM_STAGES)[number]
// 進んだ順。数字が大きいほど先の段階
export const STAGE_ORDER = [...PRELIM_STAGES, "敗者復活戦", "決勝"]
export const stageRank = (stage: string) => STAGE_ORDER.indexOf(stage)

const key = (s: string) => s.normalize("NFKC").replace(/[\s・]/g, "")

// 出典 URL（M-1 公式のコンビ番号ページ）か、同名がひとつだけのときは名前でノードを引く
export const resolver = (db: Db) => {
  const byUrl = new Map<string, Person | Group>()
  const urlOf = new Map(db.sources.map((s) => [s.id, s.source_url]))
  // M-1 は2人以上の組で出場するので、コンビとメンバーが同じ出典 URL を持つときはコンビを採る（後に入れた方が残る）
  for (const e of [...db.people, ...db.groups])
    for (const sid of e.source_ids) {
      const u = urlOf.get(sid)
      if (u) byUrl.set(u, e)
    }
  // M-1 は2人以上の組で出場するので、名前での照合はグループに限る（同名の個人を取り違えない）
  const byName = Map.groupBy(db.groups, (e) => key(e.name))
  // 旧コンビ名での出場。今その名前を名乗る組がないときだけ使う
  const byAlias = Map.groupBy(
    db.groups.flatMap((e) => e.aliases.map((a) => ({ a: key(a), e }))),
    (x) => x.a
  )
  return (url: string, name: string) => {
    const hit = byUrl.get(url)
    if (hit) return hit
    const same = byName.get(key(name)) ?? []
    if (same.length) return same.length === 1 ? same[0] : undefined
    const old = byAlias.get(key(name)) ?? []
    return old.length === 1 ? old[0].e : undefined
  }
}
export const nodeId = (e: Person | Group) =>
  `${"group_type" in e ? "g" : "p"}:${e.id}`

// 結成年が未登録のグループにだけ補う
export const mergeM1Formation = (base: Db, dump: M1FormationDump): Db => {
  const find = resolver(base)
  const years = new Map<string, number>()
  for (const [url, v] of Object.entries(dump.formed)) {
    const { name, year } = typeof v === "number" ? { name: "", year: v } : v
    const e = find(url, name)
    if (e && "group_type" in e && !e.formation_date) years.set(e.id, year)
  }
  if (!years.size) return base
  return {
    ...base,
    groups: base.groups.map((g) =>
      years.has(g.id) ? { ...g, formation_date: String(years.get(g.id)) } : g
    ),
  }
}

// 予選の進出を賞レース成績に加える。同じ大会・年・段階の記録があれば足さない
export const mergeM1Prelims = (base: Db, dump: M1PrelimsDump): Db => {
  const find = resolver(base)
  const have = new Set(
    base.competitionResults.map(
      (r) => `${r.competition_name} ${r.year} ${r.stage} ${r.entrant_id}`
    )
  )
  const sources = new Map<string, Db["sources"][number]>()
  const results: CompetitionResult[] = []
  for (const p of dump.results) {
    const e = find(p.url, p.name)
    if (!e) continue
    const entrant = nodeId(e)
    const k = `${M1} ${p.year} ${p.stage} ${entrant}`
    if (have.has(k)) continue
    have.add(k)
    const sid = `m1-prelim:${p.source_url}`
    sources.set(sid, {
      id: sid,
      source_name: `M-1グランプリ 公式サイト ${p.year} ${p.stage}`,
      source_url: p.source_url,
      source_type: "competition_official",
      published_at: null,
      checked_at: dump.fetched_at,
    })
    results.push({
      id: `m1p-${p.year}-${p.stage}-${entrant}`,
      competition_name: M1,
      year: p.year,
      entrant_id: entrant,
      stage: p.stage,
      rank: null,
      score: null,
      source_ids: [sid],
    })
  }
  return {
    ...base,
    sources: [...base.sources, ...sources.values()],
    competitionResults: [...base.competitionResults, ...results],
  }
}

// Wikipedia から補った解散年より後に M-1 へ出ている組は、一時解散や同名の別の組の記事なので解散とみなさない。
// base は Wikipedia を統合する前のデータ（そちらに解散年があればそのまま残す）
export const dropStaleDissolutions = (db: Db, base: Db): Db => {
  const last = new Map<string, number>()
  for (const r of db.competitionResults)
    if (r.competition_name === M1)
      last.set(r.entrant_id, Math.max(r.year, last.get(r.entrant_id) ?? 0))
  const known = new Set(
    base.groups.filter((g) => g.dissolution_date).map((g) => g.id)
  )
  return {
    ...db,
    groups: db.groups.map((g) =>
      g.dissolution_date &&
      !known.has(g.id) &&
      Number(g.dissolution_date.slice(0, 4)) < (last.get(`g:${g.id}`) ?? 0)
        ? { ...g, dissolution_date: null, activity_status: null }
        : g
    ),
  }
}

// 同じ年・同じ回戦の同じ日・同じ会場に出た組（予選の「同じ組」）
export const prelimPeers = (base: Db, dump: M1PrelimsDump) => {
  const find = resolver(base)
  const groups = Map.groupBy(
    dump.results.filter((p) => p.date && p.venue),
    (p) => `${p.year} ${p.stage} ${p.date} ${p.venue}`
  )
  const of = new Map<string, { ids: string[]; prelim: M1Prelim }[]>()
  for (const ps of groups.values()) {
    const ids = [
      ...new Set(
        ps.flatMap((p) => {
          const e = find(p.url, p.name)
          return e ? [nodeId(e)] : []
        })
      ),
    ]
    for (const id of ids)
      of.set(id, [
        ...(of.get(id) ?? []),
        { ids: ids.filter((x) => x !== id), prelim: ps[0] },
      ])
  }
  // 新しい年・先の回戦の組を先に
  return (id: string) =>
    (of.get(id) ?? []).toSorted(
      (a, b) =>
        b.prelim.year - a.prelim.year ||
        stageRank(b.prelim.stage) - stageRank(a.prelim.stage)
    )
}

// 予選の回戦別ページ /m1/{年}/{slug}/ のスラッグ
export const STAGE_SLUGS: Record<PrelimStage, string> = {
  "1回戦": "r1",
  "2回戦": "r2",
  "3回戦": "r3",
  準々決勝: "qf",
  準決勝: "sf",
}
// 予選の結果を集めているのは再開後の2015年から。それより前の準決勝などの記録には回戦別ページがない
const PRELIM_FROM = 2015
// 準決勝などはほかの大会にもあるので、M-1 の記録だけをリンクする
export const prelimHref = (competition: string, year: number, stage: string) =>
  competition === M1 && year >= PRELIM_FROM && stage in STAGE_SLUGS
    ? `/m1/${year}/${STAGE_SLUGS[stage as PrelimStage]}/`
    : null

// コンビ番号ページのメンバー欄（scripts/collect-m1-members.ts）。null はページなし
export type M1Member = {
  name: string
  kana: string | null
  birth: string | null
  // 「出身」欄の都道府県。読み取れない（海外等）・空欄は null。未取得（出身欄を読む前の取得分）は undefined
  from?: string | null
}
export type M1MembersDump = {
  fetched_at: string
  pages: Record<string, { name: string; members: M1Member[] } | null>
}

const text = (s: string) =>
  s
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&#0?39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim()

// メンバーごとの <dl> の「名前」「フリガナ」「生年月日（1998年01月18日）」「出身（福井県）」
export const parseM1Members = (html: string): M1Member[] =>
  [...html.matchAll(/class="member-list-con">\s*<dl>([\s\S]*?)<\/dl>/g)]
    .map((m) => {
      const f = new Map(
        [...m[1].matchAll(/<dt>([\s\S]*?)<\/dt>\s*<dd>([\s\S]*?)<\/dd>/g)].map(
          (x) => [text(x[1]), text(x[2])]
        )
      )
      const b = f.get("生年月日")?.match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/)
      return {
        name: f.get("名前") ?? "",
        kana: f.get("フリガナ") || null,
        birth: b
          ? `${b[1]}-${b[2].padStart(2, "0")}-${b[3].padStart(2, "0")}`
          : null,
        from: prefectureOf(f.get("出身")),
      }
    })
    .filter((m) => m.name)

const hira = (s: string) =>
  key(s).replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))

// 生年月日・出身地が未登録の芸人にだけ補う。組のメンバーとは名前（短縮表記も可）か読みが一人だけ一致するときに限る
export const mergeM1Members = (base: Db, dump: M1MembersDump): Db => {
  const find = resolver(base)
  const births = new Map<string, string>()
  const places = new Map<string, string>()
  const byId = new Map(base.people.map((p) => [p.id, p]))
  const membersOf = Map.groupBy(base.memberships, (m) => m.group_id)
  for (const [url, page] of Object.entries(dump.pages)) {
    if (!page) continue
    const e = find(url, page.name)
    if (!e) continue
    const people =
      "group_type" in e
        ? (membersOf.get(e.id) ?? []).map((m) => byId.get(m.person_id)!)
        : [e]
    for (const m of page.members) {
      if (!m.birth && !m.from) continue
      const same = (p: Person) =>
        key(p.name) === key(m.name) ||
        (!!m.kana && !!p.reading && hira(p.reading) === hira(m.kana))
      const short = (p: Person) =>
        key(p.name).endsWith(key(m.name)) || key(m.name).endsWith(key(p.name))
      const exact = people.filter(same)
      const hits = exact.length ? exact : people.filter(short)
      // 1人で出場した個人のノードなら名前が違っても本人
      const p =
        hits.length === 1
          ? hits[0]
          : !("group_type" in e) && page.members.length === 1
            ? e
            : undefined
      if (!p) continue
      if (m.birth && !p.birth_date) births.set(p.id, m.birth)
      if (m.from && !p.birthplace) places.set(p.id, m.from)
    }
  }
  if (!births.size && !places.size) return base
  return {
    ...base,
    people: base.people.map((p) =>
      births.has(p.id) || places.has(p.id)
        ? {
            ...p,
            ...(births.has(p.id) && { birth_date: births.get(p.id)! }),
            ...(places.has(p.id) && { birthplace: places.get(p.id)! }),
          }
        : p
    ),
  }
}
