// 芸人の YouTube チャンネル登録者数ランキング。
// 事務所の公式プロフィールに載るチャンネル（data/youtube.json）と、
// 手入力の補い（data/youtube-extra.ts）を、チャンネル単位で並べる
import { ranked, type RankRow } from "@/app/ranking/shared"
import { extraChannels } from "@/data/youtube-extra"
import { agencyName, db, graph, youtubeDump, youtubeOf } from "@/lib/db"
import { normalize } from "@/lib/graph"

export const HREF = "/ranking/youtube/"
export const TITLE = "芸人のYouTube登録者数ランキング"
export const LIMIT_FROM = 100_000
export const fetchedAt = youtubeDump.fetched_at

// 公式プロフィールに載っていても、本人のチャンネルではないもの
// （出演した番組・企業・媒体のチャンネル、芸人以外のユニットのメンバー、別の組の誤登録）
const NOT_OWN = [
  "さしはらちゃんねる",
  "スクウェア・エニックス",
  "しくじり先生",
  "あはれ!名作くん",
  "フィルムエストTV",
  "アトム",
  "ガーデンチャンネル",
  "MOVIE WALKER",
  "J:COM",
  "出版区",
  "SBI FX",
  "コカ・コーラ",
  "美的",
  "5年後の世界",
  "Anna Iriyama",
  "太田唯",
  "竹岡圭",
  "ゴリパラ見聞録",
  "UNION ARENA",
  "ラフ×ラフ",
]

export type Channel = {
  url: string
  title: string
  subscribers: number
  // 登録のある芸人・組の id。無ければ空で、名前だけを出す
  owners: string[]
  name: string
  kind: "個人" | "コンビ・グループ"
  agency: string | null
}

const labelOf = (id: string) => graph.nodes.get(id)?.label ?? id
const isGroup = (id: string) => id.startsWith("g:")

// プロフィールにチャンネルを載せている芸人・組から、持ち主を決める。
// コンビのページと1人のページにだけ載るものは、その人の個人チャンネルとみなす。
// ただし題名にコンビ名があって本人の名前が無ければ、コンビのものとする
export const ownersOf = (title: string, ids: string[]): string[] => {
  const groups = ids.filter(isGroup)
  const people = ids.filter((id) => !isGroup(id))
  if (!groups.length) return people
  if (people.length === 1 && groups.length === 1) {
    const t = normalize(title)
    const label = normalize(labelOf(groups[0]))
    // 「中川家」と「中川礼二」のように名前が重なるので、コンビ名を除いてから探す
    const rest = t.replace(label, "")
    const name = normalize(labelOf(people[0]))
    const named = [name.slice(0, 2), name.slice(-2)].some((s) =>
      rest.includes(s)
    )
    if (named || !t.includes(label)) return people
  }
  return groups
}

const listed = new Map<
  string,
  { url: string; title: string; subscribers: number; ids: string[] }
>()
for (const [prefix, nodes] of [
  ["g:", db.groups],
  ["p:", db.people],
] as const)
  for (const n of nodes)
    for (const c of youtubeOf(n.source_ids)) {
      if (!c.subscribers || NOT_OWN.some((w) => c.title.includes(w))) continue
      const hit = listed.get(c.url)
      if (hit) hit.ids.push(prefix + n.id)
      else
        listed.set(c.url, {
          url: c.url,
          title: c.title,
          subscribers: c.subscribers,
          ids: [prefix + n.id],
        })
    }

const channel = (
  c: { url: string; title: string; subscribers: number },
  owners: string[],
  fallback?: string
): Channel => ({
  url: c.url,
  title: c.title,
  subscribers: c.subscribers,
  owners,
  name: owners.length
    ? [...new Set(owners.map(labelOf))].slice(0, 3).join("・")
    : (fallback ?? ""),
  kind: owners.length > 1 || owners.some(isGroup) ? "コンビ・グループ" : "個人",
  agency: agencyName(graph.nodes.get(owners[0])?.agencyId ?? null) ?? null,
})

// 手入力の補いは、持ち主の登録を優先する（別の組のページに載っているチャンネルがあるため）
const extras = extraChannels.flatMap(({ url, owner }) => {
  const c = youtubeDump.channels[url]
  return c?.subscribers
    ? [
        channel(
          { ...c, subscribers: c.subscribers },
          /^[pg]:/.test(owner) ? [owner] : [],
          owner
        ),
      ]
    : []
})
const extraUrls = new Set(extras.map((c) => c.url))

export const channels: Channel[] = [
  ...extras,
  ...[...listed.values()]
    .filter((c) => !extraUrls.has(c.url))
    .map((c) => channel(c, ownersOf(c.title, c.ids))),
].toSorted((a, b) => b.subscribers - a.subscribers)

export const byUrl = new Map(channels.map((c) => [c.url, c]))

// 「265万」「24.9万」のように、YouTube の表示と同じ単位にする
export const man = (n: number) => Math.round(n / 1000) / 10

const rows = (cs: Channel[]): RankRow[] =>
  ranked(
    cs.map((c) => ({
      id: c.url,
      name: c.title,
      photo: graph.nodes.get(c.owners[0])?.photo ?? null,
      value: man(c.subscribers),
      detail: [c.name, c.agency].filter(Boolean).join(" / "),
    }))
  )
const big = channels.filter((c) => c.subscribers >= LIMIT_FROM)
export const all = rows(big)
export const solo = rows(big.filter((c) => c.kind === "個人")).slice(0, 30)
export const groups = rows(
  big.filter((c) => c.kind === "コンビ・グループ")
).slice(0, 30)
export const millions = channels.filter((c) => c.subscribers >= 1_000_000)

// 事務所ごとの、登録者10万人以上のチャンネル数と最多のチャンネル
export const byAgency = [
  ...Map.groupBy(
    big.filter((c) => c.agency),
    (c) => c.agency!
  ),
]
  .map(([agency, cs]) => ({ agency, count: cs.length, top: cs[0] }))
  .toSorted(
    (a, b) => b.count - a.count || b.top.subscribers - a.top.subscribers
  )
