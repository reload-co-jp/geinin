import type { Db } from "@/lib/types"

// 事務所の公式の写真がない・リンク切れの芸人とグループに補う写真。
// - data/commons-photos.json: Wikimedia Commons（scripts/collect-commons-photos.ts）。
//   CC ライセンスの写真は作者とライセンスの表示が要る
// - data/vip-photos.json: 日本タレント名鑑（scripts/collect-vip-photos.ts）。
//   VIPタイムズ社の許諾を得て掲載する
export type PhotoCredit = {
  // 写真の載っているページ（Commons のファイルページなど）
  page: string
  author: string | null
  // ライセンス名。許諾を得て掲載する写真は null
  license: string | null
  license_url: string | null
}
export type FallbackPhoto = Partial<PhotoCredit> & {
  photo: string
  page: string
}
export type FallbackPhotosDump = {
  fetched_at: string
  // キーはノードID（p:<person id> / g:<group id>）
  nodes: Record<string, FallbackPhoto>
}

// 吉本の旧プロフィールサイトの画像はリニューアルですべて 404 になった
const DEAD_PREFIX = "https://profile.yoshimoto.co.jp/assets/data/profile/"
export const isDeadPhoto = (url: string | null | undefined) =>
  !!url?.startsWith(DEAD_PREFIX)

// 写真がない・リンク切れのときだけ、dumps の先にあるものから順に補う。
// 補えないリンク切れは null にして、壊れた画像の代わりに空の枠を出す
export const mergeFallbackPhotos = (
  db: Db,
  dumps: FallbackPhotosDump[]
): Db => {
  const fill = <T extends { id: string; photo_url?: string | null }>(
    kind: "p" | "g",
    e: T
  ): T =>
    e.photo_url && !isDeadPhoto(e.photo_url)
      ? e
      : {
          ...e,
          photo_url:
            dumps.map((d) => d.nodes[`${kind}:${e.id}`]?.photo).find(Boolean) ??
            null,
        }
  return {
    ...db,
    people: db.people.map((p) => fill("p", p)),
    groups: db.groups.map((g) => fill("g", g)),
  }
}

// 表示中の写真が補ったものなら、そのクレジット
export const photoCreditOf = (
  dumps: FallbackPhotosDump[],
  nodeId: string,
  photo: string | null | undefined
): PhotoCredit | undefined => {
  const hit = dumps
    .map((d) => d.nodes[nodeId])
    .find((p) => p && p.photo === photo)
  if (!hit) return undefined
  const { page, author = null, license = null, license_url = null } = hit
  return { page, author, license, license_url }
}
