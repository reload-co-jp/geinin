// 芸人の曲・映画・ドラマの特集記事（/tokushu/songs/・movies/・dramas/）で共用する集計
import { db, groupById, personById } from "@/lib/db"
import {
  dramaBlocks,
  kohaku,
  movieBlocks,
  songBlocks,
  type Block,
  type Work,
} from "./data"

export type Kind = "songs" | "movies" | "dramas"
export const blocksOf: Record<Kind, Block[]> = {
  songs: songBlocks,
  movies: movieBlocks,
  dramas: dramaBlocks,
}
export const titles: Record<Kind, string> = {
  songs:
    "お笑い芸人が出した曲まとめ｜オリコン1位のヒット曲から紅白歌合戦の出場者まで",
  movies:
    "お笑い芸人が出演した映画まとめ｜主演作・受賞作・監督作と2026年の新作",
  dramas:
    "お笑い芸人が出演したドラマまとめ｜主演作と朝ドラ・大河、2026年の新作",
}
export const KINDS = Object.keys(titles) as Kind[]
export const hrefOf = (kind: Kind) => `/tokushu/${kind}/`

// 登録のない芸人は名前だけ（id なし）で出す
export type Name = { id: string | null; name: string }
export const nameOf = (by: string): Name => {
  if (!/^[pg]:/.test(by)) return { id: null, name: by }
  const node = (by[0] === "p" ? personById : groupById).get(by.slice(2))
  if (!node) throw new Error(`登録のない id: ${by}`)
  return { id: by, name: node.name }
}

export const worksOf = (kind: Kind): Work[] =>
  blocksOf[kind].flatMap((b) => b.works)

export const dateLabel = (date: string) => {
  const [y, m, d] = date.split("-").map(Number)
  return `${y}年${m ? `${m}月` : ""}${d ? `${d}日` : ""}`
}

export const wikiUrl = (title: string) =>
  `https://ja.wikipedia.org/wiki/${encodeURIComponent(title.replaceAll(" ", "_"))}`

// オリコン週間1位になった曲
export const numberOnes = worksOf("songs").filter(
  (w) => w.award === "オリコン最高1位"
)

// 芸人・組が載っている記事。組で載せた作品はメンバー個人のページからもたどれるようにする
const kindsById = new Map<string, Set<Kind>>()
for (const kind of KINDS) {
  const listed = [
    ...worksOf(kind).flatMap((w) => w.by),
    ...(kind === "songs" ? kohaku.flatMap((k) => k.by) : []),
  ]
  for (const by of listed) {
    const members = by.startsWith("g:")
      ? db.memberships
          .filter((m) => `g:${m.group_id}` === by && m.status === "current")
          .map((m) => `p:${m.person_id}`)
      : []
    for (const id of [by, ...members])
      kindsById.set(id, (kindsById.get(id) ?? new Set()).add(kind))
  }
}
export const kindsOf = (nodeId: string): Kind[] =>
  KINDS.filter((k) => kindsById.get(nodeId)?.has(k))
