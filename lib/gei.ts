// 芸の種類（漫才・コント・モノマネ・歌ネタなど）のタグ。1組・1人にいくつでも付く。
// 推測では付けず、次の根拠があるものだけを付け、根拠も一緒に持つ
// - Wikipedia の基礎情報（芸風・ネタ作成者）と、記事冒頭の肩書き（data/gei-wiki.json）
// - 演じる芸が決まっている賞レースの記録（M-1 → 漫才、キングオブコント → コントなど）
// - 吉本興業の公式プロフィールの特技欄と区分
// - 歌ネタ王決定戦など、小さな賞レースの優勝と手入力（data/gei.ts）
import { GEI_TAGS, geiTagsIn, type GeiSlug } from "@/lib/gei-tags"
import { nameParts } from "@/lib/wiki-text"
import type { Db } from "@/lib/types"

// Wikipedia の1記事から取り出した、芸の種類の分かる語
export type GeiWiki = {
  title: string
  // 基礎情報の「芸風」「ジャンル」に並ぶ項目
  style?: string[]
  // 記事冒頭の定義文にある肩書き（「漫才師」「ものまねタレント」など）
  roles?: string[]
  // 「漫才：剛、コント：礼二」のように、ネタ作成者の欄に書き分けられた芸
  writes?: string[]
}
export type GeiWikiDump = {
  fetched_at: string
  // キーはノードID。芸の種類の分かる記載が無い記事は載せない
  nodes: Record<string, GeiWiki>
}

const ROLE =
  /漫才(?:師|コンビ|トリオ|グループ)|コント(?:師|コンビ|トリオ|グループ|ユニット)|漫談家|落語家|噺家|講談師|浪曲師|浪曲漫才|(?:ものまね|モノマネ|物真似)(?:タレント|芸人|師)|声帯模写|歌ネタ芸人|音曲漫才|コミックバンド|喜劇(?:俳優|役者|女優)|マジシャン|手品師|奇術師|腹話術師|大道芸人|曲芸師|ジャグラー|パントマイマー|ピン芸人/g
// 肩書きの語が本人のことでない言い回し（「漫才師の父を持つ」「落語家の弟子」など）
const OTHERS = /の(?:父|母|息子|娘|子|孫|弟子|妻|夫|兄|弟|姉|妹|長男|長女|次男)/

export const extractGei = (content: string): Omit<GeiWiki, "title"> => {
  const { fields, lead } = nameParts(content)
  const items = [fields.get("芸風"), fields.get("ジャンル")].flatMap((v) =>
    (v ?? "")
      // 括弧の中の区切りでは分けない
      .split(/\n|[、,，/／・](?![^（(\n]*[）)])/)
      .map((s) => s.replace(/^[*＊]\s*/, "").trim())
      .filter((s) => geiTagsIn(s).length > 0)
  )
  const roles = [...lead.matchAll(ROLE)]
    .filter((m) => !OTHERS.test(lead.slice(m.index + m[0].length).slice(0, 3)))
    .map((m) => m[0])
  const writes = [
    ...(fields.get("ネタ作成者") ?? "").matchAll(
      /(漫才|コント)[^、。\n]{0,6}[:：]/g
    ),
  ].map((m) => m[1])
  return {
    ...(items.length && { style: [...new Set(items)] }),
    ...(roles.length && { roles: [...new Set(roles)] }),
    ...(writes.length && { writes: [...new Set(writes)] }),
  }
}

export type GeiEvidence = {
  // 「M-1グランプリ2024 決勝」など
  text: string
  url?: string
  // 特技欄だけでは持ちネタとは限らないので、一覧では後ろに並べる
  skill?: true
}
export type GeiEntry = { slug: GeiSlug; evidence: GeiEvidence[] }
export type ManualGei = {
  tag: GeiSlug
  // 記事から分かる事実
  text: string
  url: string
}

// 演じる芸が決まっている大会。from は、その段階以上に進んだ記録だけを根拠にする
const RACES: Record<string, { tags: GeiSlug[]; from?: string[] }> = {
  "M-1グランプリ": {
    tags: ["manzai"],
    // 1・2回戦だけの出場には、ふだんは別の芸をする組の記念出場も多い
    from: ["3回戦", "準々決勝", "準決勝", "敗者復活戦", "決勝"],
  },
  "THE SECOND": { tags: ["manzai"] },
  キングオブコント: { tags: ["conte"] },
  // 漫才とコントの両方で競う
  ダブルインパクト: { tags: ["manzai", "conte"] },
  "R-1グランプリ": { tags: ["pin"] },
}
const STAGES = ["3回戦", "準々決勝", "敗者復活戦", "準決勝", "決勝"]

export type GeiSources = {
  wiki: GeiWikiDump
  manual: Record<string, ManualGei[]>
  // 小さな賞レースの優勝
  wins: (ManualGei & { id: string })[]
  // 根拠に合っていても付けないもの
  exclude: Record<string, GeiSlug[]>
  // 吉本興業の公式プロフィールの特技と区分
  official: (e: {
    source_ids: string[]
  }) => { skills: string[]; categories: string[] } | null
}

const MAX_EVIDENCE = 3

// ノードID → 芸の種類。本人・その組に直接付くものだけ（所属する組の分は geiOfNode で足す）
export const geiIndex = (db: Db, src: GeiSources) => {
  const out = new Map<string, Map<GeiSlug, GeiEvidence[]>>()
  const nodes = new Set([
    ...db.people.map((p) => `p:${p.id}`),
    ...db.groups.map((g) => `g:${g.id}`),
  ])
  const add = (id: string, slug: GeiSlug, e: GeiEvidence) => {
    if (!nodes.has(id) || src.exclude[id]?.includes(slug)) return
    // 「ピン芸人2人によるコンビ」のような記事の語で、組にピンネタを付けない
    if (slug === "pin" && id.startsWith("g:")) return
    const tags = out.get(id) ?? new Map<GeiSlug, GeiEvidence[]>()
    out.set(id, tags)
    const list = tags.get(slug) ?? []
    tags.set(slug, list)
    if (list.length < MAX_EVIDENCE && !list.some((x) => x.text === e.text))
      list.push(e)
  }

  for (const [id, xs] of Object.entries(src.manual))
    for (const { tag, text, url } of xs) add(id, tag, { text, url })
  for (const { id, tag, text, url } of src.wins) add(id, tag, { text, url })

  for (const [id, w] of Object.entries(src.wiki.nodes)) {
    const url = `https://ja.wikipedia.org/wiki/${encodeURIComponent(w.title)}`
    const cite = (words: string[] | undefined, from: string) => {
      for (const word of words ?? [])
        for (const slug of geiTagsIn(word))
          add(id, slug, { text: `Wikipediaの${from}に「${word}」`, url })
    }
    cite(w.style, "芸風欄")
    cite(w.writes, "ネタ作成者欄")
    cite(w.roles, "記事冒頭")
  }

  for (const e of db.people) {
    const o = src.official(e)
    for (const skill of o?.skills ?? [])
      for (const slug of geiTagsIn(skill))
        add(`p:${e.id}`, slug, {
          text: `公式プロフィールの特技に「${skill}」`,
          skill: true,
        })
    for (const [category, slug] of [
      ["落語家", "rakugo"],
      ["新喜劇", "kigeki"],
    ] as const)
      if (o?.categories.includes(category))
        add(`p:${e.id}`, slug, {
          text: `公式プロフィールの区分が「${category}」`,
        })
  }

  // 大会ごとに、一番先まで進んだ（同じなら新しい）記録を1つだけ根拠にする
  const best = new Map<string, Db["competitionResults"][number]>()
  for (const r of db.competitionResults) {
    const race = RACES[r.competition_name]
    if (!race || (race.from && !race.from.includes(r.stage))) continue
    const key = `${r.entrant_id} ${r.competition_name}`
    const cur = best.get(key)
    const d = cur ? STAGES.indexOf(r.stage) - STAGES.indexOf(cur.stage) : 1
    if (!cur || d > 0 || (d === 0 && r.year > cur.year)) best.set(key, r)
  }
  for (const r of best.values())
    for (const slug of RACES[r.competition_name].tags)
      add(r.entrant_id, slug, {
        text: `${r.competition_name}${r.year} ${r.stage}`,
      })

  const order = new Map<GeiSlug, number>(GEI_TAGS.map((t, i) => [t.slug, i]))
  return new Map(
    [...out].map(([id, tags]) => [
      id,
      [...tags]
        .map(([slug, evidence]): GeiEntry => ({ slug, evidence }))
        .toSorted((a, b) => order.get(a.slug)! - order.get(b.slug)!),
    ])
  )
}

// 芸人には、いま所属しているコンビ・グループの芸も合わせて返す。根拠には組の名前を添える
export const geiOfNode = (db: Db, index: Map<string, GeiEntry[]>) => {
  const groups = new Map(
    db.groups
      .filter((g) => !g.dissolution_date && g.activity_status !== "disbanded")
      .map((g) => [g.id, g.name])
  )
  const groupsOf = Map.groupBy(
    db.memberships.filter(
      (m) => m.status === "current" && groups.has(m.group_id)
    ),
    (m) => m.person_id
  )
  return (nodeId: string): GeiEntry[] => {
    const own = index.get(nodeId) ?? []
    if (!nodeId.startsWith("p:")) return own
    const all = [
      ...own,
      ...(groupsOf.get(nodeId.slice(2)) ?? []).flatMap((m) =>
        (index.get(`g:${m.group_id}`) ?? []).map((e) => ({
          ...e,
          evidence: e.evidence.map((x) => ({
            ...x,
            text: `${groups.get(m.group_id)}：${x.text}`,
          })),
        }))
      ),
    ]
    return GEI_TAGS.flatMap(({ slug }) => {
      const evidence = all.filter((e) => e.slug === slug)
      return evidence.length
        ? [{ slug, evidence: evidence.flatMap((e) => e.evidence) }]
        : []
    })
  }
}
