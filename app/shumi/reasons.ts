// その趣味・特技の芸人として載せる根拠。公式プロフィールの欄のほか、
// 「アメトーーク！」でその趣味をテーマにした回への出演を添える
import dump from "@/data/ametalk.json"
import { score } from "@/app/doki/shared"
import { currentGroups } from "@/lib/current-groups"
import { extraEpisodes, experts } from "@/data/shumi-extra"
import { db, graph, membersOfGroup } from "@/lib/db"
import { normalize } from "@/lib/graph"
import { topics, topicsOf, type Member, type Topic } from "./model"

export const ametalkFetchedAt = dump.fetched_at

// 種類ごとの、趣味・特技をテーマにした回。語で機械的に拾うと「絵心ない芸人」「パチンコバイト芸人」
// 「熊元プロレス大好き芸人」のような別の話題が混ざるので、1つずつ指定する
const THEMES: Record<string, RegExp> = {
  yakyu:
    /野球部芸人|ピッチャー芸人|ベイスターズ芸人|阪神タイガース芸人|侍ジャパン|高校野球|草野球|バファローズ芸人|ジャイアンツ芸人|ノムさん|イチロー芸人|大谷翔平|イーグルス芸人/,
  soccer: /ケイスケホンダ|サッカー日本代表/,
  basketball: /バスケW杯|NBA大好き/,
  tennis: /ソフトテニス部/,
  golf: /ゴルフやってる/,
  budo: /空手やってた|キックボクシング大好き/,
  prowrestling: /女子プロレス芸人|新日本プロレス|^プロレス大好き|猪木|WWE/,
  kintore: /筋トレ芸人|筋肉ついて/,
  mahjong: /麻雀/,
  shogi: /将棋/,
  keiba: /競馬大好き/,
  game: /ゲーム大好き/,
  guitar: /ギター芸人/,
  uta: /カラオケ大好き/,
  movie: /トム・クルーズ|STAR WARS/,
  manga:
    /マンガ大好き|漫画サミット|NARUTO|ブルーロック|進撃の巨人|こち亀|ろくでなしBLUES|HUNTER×HUNTER|ヤングマガジン/,
  dokusho: /読書芸人/,
  sake: /家飲み/,
  sauna: /サウナ芸人/,
  tsuri: /釣り大好き/,
  bike: /バイク芸人/,
  camp: /キャンプたのしい/,
  gourmet:
    /蒙古タンメン|兆楽|鳥貴族|洋食屋|喫茶店大好き|甘い物大好き|揚げ物大好き|ひとり飯/,
  pet: /猫メロメロ/,
  kaden: /家電芸人/,
  fashion:
    /古着大好き|スニーカー芸人|ジーンズ大好き|革ジャン大好き|洋服リメイク/,
  kuruma: /^車大好き|旧車|ハイエース/,
  tetsudo: /^鉄道ファンクラブ/,
  idol: /BiSH/,
  rekishi: /神社仏閣/,
}

// 出演者名 → 登録のある芸人。同じ名前が複数あるときは、誰のことか分からないので使わない
const idsByName = Map.groupBy(
  [
    ...db.people.map((p) => ({
      id: `p:${p.id}`,
      names: [p.name, ...p.aliases],
    })),
    ...db.groups.map((g) => ({
      id: `g:${g.id}`,
      names: [g.name, ...g.aliases],
    })),
  ].flatMap(({ id, names }) =>
    [...new Set(names.map(normalize))].map((name) => ({ id, name }))
  ),
  (x) => x.name
)
// 組の名前で載っている回は、いまのメンバー全員の出演とみなす
export const peopleOf = (name: string): string[] => {
  const hits = idsByName.get(normalize(name)) ?? []
  if (hits.length !== 1) return []
  const { id } = hits[0]
  return id.startsWith("p:")
    ? [id]
    : (membersOfGroup.get(id.slice(2)) ?? [])
        .filter((m) => m.status === "current")
        .map((m) => `p:${m.person_id}`)
}

export type Appearance = {
  theme: string
  date: string
  url: string
  // 登録のある出演者
  people: string[]
  // 出演者の出典（WEBザテレビジョン以外のとき）
  source?: string
}

const appearances = new Map<string, Appearance[]>(
  topics.map((t) => [
    t.slug,
    dump.episodes
      .flatMap((e) =>
        e.themes
          .filter((x) => THEMES[t.slug]?.test(x.name.normalize("NFKC")))
          .map((x) => ({
            theme: x.name,
            date: e.date,
            url: e.url,
            people: [...new Set(x.cast.flatMap(peopleOf))],
          }))
      )
      .concat(extraEpisodes.filter((e) => e.topic === t.slug))
      .filter((a) => a.people.length > 0)
      .toSorted((a, b) => (a.date < b.date ? 1 : -1)),
  ])
)
// その趣味・特技をテーマにした回（新しい順）
export const appearancesOf = (t: Topic) => appearances.get(t.slug)!
export const appearancesBy = (t: Topic, id: string) =>
  appearancesOf(t).filter((a) => a.people.includes(id))

// くわしいことを伝える記事（手入力）
export const notesBy = (t: Topic, id: string) =>
  experts.filter((e) => e.topic === t.slug && e.person === id)

// 公式プロフィールからは一覧に入らないが、記事やテーマの回への出演がある芸人（他事務所を含む）。
// 記事のある人を先に、出演回数の多い順
export const others = (t: Topic) => {
  const listed = new Set(t.members.map((m) => m.id))
  return [
    ...new Set([
      ...experts.filter((e) => e.topic === t.slug).map((e) => e.person),
      ...appearancesOf(t).flatMap((a) => a.people),
    ]),
  ]
    .filter((id) => !listed.has(id))
    .map((id) => ({
      id,
      name: graph.nodes.get(id)?.label ?? id,
      photo: graph.nodes.get(id)?.photo ?? null,
      group: currentGroups(id)[0]?.name ?? null,
      appearances: appearancesBy(t, id),
      notes: notesBy(t, id),
    }))
    .toSorted(
      (a, b) =>
        b.notes.length - a.notes.length ||
        b.appearances.length - a.appearances.length ||
        score(b.id) - score(a.id) ||
        (a.id < b.id ? -1 : 1)
    )
}

// 「公式プロフィールの特技欄に「野球」」のような、一覧に載せている根拠の文
export const profileReason = (m: Pick<Member, "skills" | "hobbies">) =>
  [["特技", m.skills] as const, ["趣味", m.hobbies] as const]
    .filter(([, ws]) => ws.length > 0)
    .map(([field, ws]) => `${field}欄に${ws.map((w) => `「${w}」`).join("")}`)
    .join("、")

// 芸人ページ用。種類ごとの根拠
export const reasonsOf = (id: string) =>
  topics.flatMap((topic) => {
    const member = topic.members.find((m) => m.id === id) ?? null
    const tv = appearancesBy(topic, id)
    const notes = notesBy(topic, id)
    // ギャンブルは、競馬やパチンコに入っていればそちらだけを出す
    if (topic.umbrella && topicsOf(id).some((x) => topic.match.test(x.label)))
      return []
    return member || tv.length || notes.length
      ? [{ topic, member, tv, notes }]
      : []
  })
