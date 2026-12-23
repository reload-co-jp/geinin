import { programSlug } from "@/lib/graph"
import type { Db, Group, Person } from "@/lib/types"

// scripts/import-agencies.mjs が出力する data/agencies.json の形
export type AgencyTalent = {
  agency: string
  url: string
  name: string
  kana: string | null
  // null は詳細ページ未取得、または公式に画像がない
  // aliases は旧芸名。left は公式のメンバー欄から外れた人で、値は分かっている脱退日（不明なら true）。
  // 芸人の id は並び順から決まるので、外れた人も消さずに残す
  members:
    | {
        name: string
        kana: string | null
        aliases?: string[]
        left?: string | true
      }[]
    | null
  // 旧芸名・旧コンビ名
  aliases?: string[]
  // 先に登録された同名の芸人とは別人。名前で統合せず、新しい芸人として登録する
  distinct?: true
  photo?: string | null
}
export type AgencyDump = { fetched_at: string; talents: AgencyTalent[] }

const key = (s: string) => s.normalize("NFKC").replace(/[\s・]/g, "")
const hiragana = (s: string) =>
  s.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))
// 読みが無いときは、名前が仮名だけならそれを読みとする
const reading = (name: string, kana: string | null) =>
  kana ?? (/^[ぁ-んァ-ヶー・\s]+$/.test(name) ? hiragana(name) : "")
const M1 = "https://www.m-1gp.com/"
// M-1 公式サイトのコンビ番号は事務所サイトの数字IDと衝突しうるので区別する
const slug = (url: string) =>
  (url.startsWith(M1) ? "m1-" : "") + url.match(/([^/?=]+?)(?:\.html)?\/?$/)![1]
// URL 末尾が日本語（パーセントエンコードを含む）だと id をページの URL に使えない
// （静的書き出しのディレクトリ名とリクエスト URL が一致せず 404 になる）ので、
// デコードした文字列のハッシュにする
const idSlug = (url: string) => {
  const s = slug(url)
  return /^[\w.-]+$/.test(s) ? s : programSlug(decodeURIComponent(s))
}
export const sourceId = (t: AgencyTalent) => `${t.agency}:${slug(t.url)}`

// 吉本以外の事務所公式サイトの取得結果を統合する。既存レコードは id を保ち、空欄だけ補う
export const mergeAgencies = (base: Db, dump: AgencyDump): Db => {
  const people = base.people.map((p) => ({ ...p }))
  const groups = base.groups.map((g) => ({ ...g }))
  const memberships = [...base.memberships]
  const peopleByName = new Map(
    people.flatMap((p) => [p.name, ...p.aliases].map((n) => [key(n), p]))
  )
  const groupsByName = new Map(
    groups.flatMap((g) => [g.name, ...g.aliases].map((n) => [key(n), g]))
  )
  const membersOf = (gid: string) =>
    memberships
      .filter((m) => m.group_id === gid)
      .map((m) => people.find((p) => p.id === m.person_id)!)
  const join = (person_id: string, group_id: string, left?: string | true) =>
    memberships.push({
      person_id,
      group_id,
      role: null,
      start_date: null,
      end_date: typeof left === "string" ? left : null,
      status: left ? "former" : "current",
    })
  const newPerson = (
    id: string,
    name: string,
    kana: string | null,
    t: AgencyTalent,
    aliases: string[] = []
  ): Person => {
    const p: Person = {
      id,
      name,
      reading: reading(name, kana),
      aliases,
      photo_url: t.photo,
      agency_id: t.agency,
      debut_date: null,
      birth_date: null,
      training_school: null,
      training_school_term: null,
      biography: null,
      activity_status: null,
      source_ids: [sourceId(t)],
    }
    people.push(p)
    return p
  }
  const tag = (e: Person | Group, t: AgencyTalent) => {
    e.agency_id ??= t.agency
    e.source_ids = [...e.source_ids, sourceId(t)]
  }

  for (const t of dump.talents) {
    const id = `${t.agency}-${idSlug(t.url)}`
    // 本人の名前だけが載る個人ページはメンバー扱いしない
    const members = (t.members ?? []).filter((m) => key(m.name) !== key(t.name))
    const existing = t.distinct
      ? undefined
      : (groupsByName.get(key(t.name)) ?? peopleByName.get(key(t.name)))
    if (existing) {
      tag(existing, t)
      existing.photo_url ??= t.photo
      if ("group_type" in existing) {
        // 既存メンバーは「松尾」→「松尾駿」のような短縮表記でも照合し、メンバー未登録のグループにだけ追加する
        const current = membersOf(existing.id)
        for (const m of members) {
          const p = current.find((p) => key(p.name).endsWith(key(m.name)))
          if (p) tag(p, t)
        }
        if (!current.length)
          members.forEach((m, i) =>
            join(
              newPerson(`${id}-${i + 1}`, m.name, m.kana, t, m.aliases).id,
              existing.id,
              m.left
            )
          )
      }
      continue
    }
    // 詳細未取得のものは種別が判らないため新規には作らない
    if (!t.members) continue
    if (!members.length) {
      const p = newPerson(id, t.name, t.kana, t, t.aliases)
      if (!t.distinct) peopleByName.set(key(t.name), p)
      continue
    }
    const g: Group = {
      id,
      name: t.name,
      reading: reading(t.name, t.kana),
      aliases: t.aliases ?? [],
      photo_url: t.photo,
      group_type:
        members.length === 2 ? "combi" : members.length === 3 ? "trio" : "unit",
      formation_date: null,
      dissolution_date: null,
      agency_id: t.agency,
      activity_status: null,
      source_ids: [sourceId(t)],
    }
    groups.push(g)
    groupsByName.set(key(g.name), g)
    members.forEach((m, i) =>
      join(
        newPerson(`${id}-${i + 1}`, m.name, m.kana, t, m.aliases).id,
        g.id,
        m.left
      )
    )
  }

  const agencyName = new Map(base.agencies.map((a) => [a.id, a.name]))
  return {
    ...base,
    people,
    groups,
    memberships,
    sources: [
      ...base.sources,
      ...dump.talents.map((t) => ({
        id: sourceId(t),
        source_name: t.url.startsWith(M1)
          ? `M-1グランプリ 公式サイト「${t.name}」`
          : `${agencyName.get(t.agency) ?? t.agency} 公式プロフィール「${t.name}」`,
        source_url: t.url,
        source_type: "official" as const,
        published_at: null,
        checked_at: dump.fetched_at,
      })),
    ],
  }
}

// 事務所公式の詳細ページから読み取った生年月日（scripts/collect-agency-births.ts）。
// キーはページ URL、値は「名前 → YYYY-MM-DD」。null はページなし
export type AgencyBirthsDump = {
  fetched_at: string
  pages: Record<string, Record<string, string> | null>
}

const DATE =
  /((?:19|20)\d{2})\s*[年./-]\s*(\d{1,2})\s*[月./-]\s*(\d{1,2})\s*日?/g
const pad = (n: string) => n.padStart(2, "0")

// ページ本文から「生年月日」欄の日付を拾い、直前に書かれたメンバー名に割り当てる。
// 1人に別々の日付が割り当たる名前は捨てる。個人ページ（names が1人）はページ内の生年月日が1つだけのときに限る
export const parseBirths = (html: string, names: string[]) => {
  const body = (html.split(/<\/head>/i)[1] ?? html)
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
  const dates: { at: number; date: string }[] = []
  for (const label of body.matchAll(/生年月日|誕生日/g)) {
    // 欄名の直後（次の欄名まで）にある日付。グループの表では1つの欄に全員分が並ぶこともある
    const rest = body.slice(label.index + label[0].length, label.index + 80)
    const until = rest.search(/[^\d\s年月日./()（）:：■-]/)
    for (const m of (until < 0 ? rest : rest.slice(0, until)).matchAll(DATE))
      dates.push({
        at: label.index,
        date: `${m[1]}-${pad(m[2])}-${pad(m[3])}`,
      })
  }
  const out: Record<string, string> = {}
  if (!dates.length) return out
  if (names.length === 1) {
    const ds = new Set(dates.map((d) => d.date))
    if (ds.size === 1) out[names[0]] = [...ds][0]
    return out
  }
  const spots = names.flatMap((name) =>
    // 「長瀬 弘人」「長瀬弘人」のような空白のゆれを許す
    [
      ...body.matchAll(
        new RegExp([...name.replace(/\s/g, "")].map(escape).join("\\s*"), "g")
      ),
    ].map((m) => ({
      at: m.index,
      name,
    }))
  )
  const got = new Map<string, Set<string>>()
  const add = (name: string, date: string) =>
    got.set(name, (got.get(name) ?? new Set()).add(date))
  for (const ds of Map.groupBy(dates, (d) => d.at).values()) {
    // 1つの欄にメンバー全員分の日付が並ぶ表（左から順）
    if (ds.length > 1) {
      if (ds.length === names.length)
        names.forEach((n, i) => add(n, ds[i].date))
      continue
    }
    const near = spots
      .filter((s) => s.at < ds[0].at)
      .reduce<(typeof spots)[number] | undefined>(
        (a, s) => (!a || s.at > a.at ? s : a),
        undefined
      )
    if (near) add(near.name, ds[0].date)
  }
  for (const [name, ds] of got) if (ds.size === 1) out[name] = [...ds][0]
  // 違う2人に同じ日付が割り当たったら取り違えの疑いがあるので両方捨てる
  const count = Map.groupBy(Object.entries(out), ([, d]) => d)
  for (const [, xs] of count)
    if (xs.length > 1) for (const [n] of xs) delete out[n]
  return out
}
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

// 事務所公式の生年月日を、その出典を持つ芸人のうち未登録の人にだけ補う
export const mergeAgencyBirths = (
  base: Db,
  talents: AgencyDump,
  dump: AgencyBirthsDump
): Db => {
  const byUrl = new Map(talents.talents.map((t) => [t.url, t]))
  const bySource = new Map<string, Person[]>()
  for (const p of base.people)
    for (const s of p.source_ids)
      bySource.set(s, [...(bySource.get(s) ?? []), p])
  const births = new Map<string, string>()
  for (const [url, page] of Object.entries(dump.pages)) {
    const t = byUrl.get(url)
    if (!page || !t) continue
    const people = bySource.get(sourceId(t)) ?? []
    for (const [name, date] of Object.entries(page)) {
      const exact = people.filter((p) => key(p.name) === key(name))
      const hits = exact.length
        ? exact
        : people.filter(
            (p) =>
              key(p.name).endsWith(key(name)) || key(name).endsWith(key(p.name))
          )
      if (hits.length === 1 && !hits[0].birth_date) births.set(hits[0].id, date)
    }
  }
  if (!births.size) return base
  return {
    ...base,
    people: base.people.map((p) =>
      births.has(p.id) ? { ...p, birth_date: births.get(p.id)! } : p
    ),
  }
}
