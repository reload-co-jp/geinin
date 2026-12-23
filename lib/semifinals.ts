import type { CompetitionResult, Db, Group, Person } from "@/lib/types"

// お笑いナタリーの大会ページから集めた準決勝進出者（scripts/collect-semifinals.ts）を
// 賞レース成績に統合する。名前だけの記録なので、登録済みの芸人・グループと一意に対応するものだけを足す

export type SemifinalEvent = {
  competition: string
  year: number
  source_url: string
  names: string[]
}
export type SemifinalsDump = {
  fetched_at: string | null
  events: SemifinalEvent[]
}

const decode = (s: string) =>
  s
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&#0?39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim()

// 「準決勝進出者」の見出しから次の見出しまでに「 / 」区切りで並ぶ名前。
// 敗者復活戦の出場者が小見出し付きで続く年は、準決勝の分だけを読む
export const parseSemifinalists = (html: string): string[] => {
  const body = html.match(
    /<h2>\s*準決勝進出者\s*<\/h2>([\s\S]*?)(?=<a id=|<h2|$)/
  )?.[1]
  if (!body) return []
  const semi = body
    .split(/<h3[^>]*>\s*敗者復活戦\s*<\/h3>/)[0]
    .replace(/<h3[\s\S]*?<\/h3>/g, "")
  return semi
    .split(/\s\/\s/)
    .map(decode)
    .filter(Boolean)
}

const key = (s: string) =>
  s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\s・.。!☆]/g, "")

// 名前だけでは引けないもの（改名・表記ゆれ・同名の重複登録）。値はノード id
export const SEMIFINAL_ALIASES: Record<string, string> = {
  学天即: "g:y2870",
  // 1人の芸人として登録されているコンビ・トリオ
  インスタントジョンソン: "p:ohtapro-instantjonson",
  ずん: "p:asai-zun",
  // 旧名ラフレクランでの出場。登録の結成年より前の年があるため個別に指定する
  コットン: "g:y6040",
  COWCOW善し: "p:y193",
  COWCOW山田: "p:y193",
  なおき: "p:nakatanaoki",
  錦笑亭満堂: "p:sanyuteikomori",
  アインシュタイン稲田: "p:inadanaoki",
  "クロスバー直撃・前野": "p:maenoyusuke",
  "バッファロー吾郎・木村": "p:y108",
  シャンプーハットこいで: "p:koide",
  シャンプーハット恋さん: "p:koide",
  トンツカタンお抹茶: "p:omaccha",
  さすらいラビー中田: "p:nakatakazunobu",
  赤プル: "p:ohtapro-akaplu",
  島田秀平: "p:horipro-com-shimada_shuhei",
}

// 改名の前後などで別々に登録されている同じ出場者。集計ではまとめて数える（左を右に寄せる）
export const SAME_ENTRANT: Record<string, string> = {
  "g:indians": "g:y5204", // インディアンス → ちょんまげラーメン
  "p:yamadayoshi": "p:y193", // COWCOW 山田與志 → 善し
}

type Entity = Person | Group

// 名前 → ノード id。一意に決まらなければ null
export const semifinalResolver = (db: Db) => {
  const index = <T extends Entity>(xs: T[]) => {
    const m = new Map<string, T[]>()
    for (const x of xs)
      for (const k of new Set([x.name, ...x.aliases].map(key)))
        m.set(k, [...(m.get(k) ?? []), x])
    return m
  }
  const people = index(db.people)
  const groups = index(db.groups)
  const personById = new Map(db.people.map((p) => [p.id, p]))
  const membersOf = Map.groupBy(db.memberships, (m) => m.group_id)
  const soloFinalists = new Set(
    db.competitionResults
      .filter((r) => isSolo(r.competition_name) && r.stage === "決勝")
      .map((r) => r.entrant_id)
  )

  // 同じ人が重複登録されていれば、決勝の記録がある方、M-1 の出場単位から作られていない方の順に採る
  const pick = (ps: Person[]) => {
    const same = [
      ...new Set([...ps, ...ps.flatMap((p) => people.get(key(p.name)) ?? [])]),
    ]
    const finalist = same.filter((p) => soloFinalists.has(`p:${p.id}`))
    if (finalist.length === 1) return finalist[0].id
    if (ps.length === 1) return ps[0].id
    const official = ps.filter((p) => !p.id.includes("-m1-"))
    return official.length === 1 ? official[0].id : null
  }

  // 「霜降り明星・粗品」「COWCOW善し」のような、コンビ名を前に付けたピンの名義
  const members = (name: string): Person[] => {
    const k = key(name)
    for (let i = k.length - 1; i > 0; i--) {
      const rest = k.slice(i)
      const hits = (groups.get(k.slice(0, i)) ?? [])
        .flatMap((g) => membersOf.get(g.id) ?? [])
        .flatMap((m) => personById.get(m.person_id) ?? [])
        .filter((p) =>
          [p.name, ...p.aliases]
            .map(key)
            .some((n) => n.startsWith(rest) || n.endsWith(rest))
        )
      if (hits.length) return [...new Set(hits)]
    }
    return []
  }

  return (name: string, competition: string, year: number): string | null => {
    const alias = SEMIFINAL_ALIASES[name]
    if (alias) return alias
    if (!isSolo(competition)) {
      const gs = groups.get(key(name)) ?? []
      // 大会より後に結成された組は同名の別の組
      return gs.length === 1 &&
        !(Number(gs[0].formation_date?.slice(0, 4)) > year)
        ? `g:${gs[0].id}`
        : null
    }
    const exact = people.get(key(name)) ?? []
    const id = pick(exact.length ? exact : members(name))
    return id && `p:${id}`
  }
}

// ピン芸の大会だけ個人、それ以外は2人以上の組の大会
export const isSolo = (competition: string) => competition === "R-1グランプリ"

export const mergeSemifinals = (base: Db, dump: SemifinalsDump): Db => {
  const find = semifinalResolver(base)
  const id = (c: string, y: number, e: string) => `${c} ${y} ${e}`
  const have = new Set(
    base.competitionResults
      .filter((r) => r.stage === "準決勝")
      .map((r) => id(r.competition_name, r.year, r.entrant_id))
  )
  const sources: Db["sources"] = []
  const results: CompetitionResult[] = []
  for (const e of dump.events) {
    const sid = `semifinal:${e.source_url}`
    sources.push({
      id: sid,
      source_name: `お笑いナタリー ${e.competition}${e.year} 準決勝進出者`,
      source_url: e.source_url,
      source_type: "media",
      published_at: null,
      checked_at: dump.fetched_at,
    })
    for (const name of e.names) {
      const entrant = find(name, e.competition, e.year)
      const k = entrant && id(e.competition, e.year, entrant)
      if (!k || have.has(k)) continue
      have.add(k)
      results.push({
        id: `sf-${k}`,
        competition_name: e.competition,
        year: e.year,
        entrant_id: entrant,
        stage: "準決勝",
        rank: null,
        score: null,
        source_ids: [sid],
      })
    }
  }
  return {
    ...base,
    sources: [...base.sources, ...sources],
    competitionResults: [...base.competitionResults, ...results],
  }
}

export type UnlinkedSemifinal = {
  name: string
  competition: string
  year: number
}
// 準決勝に進んだが当サイトに登録がない（または同名を区別できない）名前。回数の集計から漏らさないために使う
export const unlinkedSemifinals = (
  base: Db,
  dump: SemifinalsDump,
  // M-1 公式の予選記録のうち、ノードと対応しない準決勝の出場組
  m1: UnlinkedSemifinal[]
): UnlinkedSemifinal[] => {
  const find = semifinalResolver(base)
  return [
    ...dump.events.flatMap((e) =>
      e.names.map((name) => ({
        name,
        competition: e.competition,
        year: e.year,
      }))
    ),
    ...m1,
  ].filter((x) => !find(x.name, x.competition, x.year))
}
