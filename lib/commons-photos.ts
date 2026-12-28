import type { Db } from "@/lib/types"

// scripts/collect-commons-photos.ts が Wikimedia Commons から取得した写真。
// CC ライセンスの写真は作者とライセンスの表示が要るので、写真と一緒に持つ
export type PhotoCredit = {
  // Commons のファイルページ
  page: string
  author: string | null
  license: string
  license_url: string | null
}
export type CommonsPhoto = PhotoCredit & { photo: string }
export type CommonsPhotosDump = {
  fetched_at: string
  // キーはノードID（p:<person id> / g:<group id>）
  nodes: Record<string, CommonsPhoto>
}

// 吉本の旧プロフィールサイトの画像はリニューアルですべて 404 になった
const DEAD_PREFIX = "https://profile.yoshimoto.co.jp/assets/data/profile/"
export const isDeadPhoto = (url: string | null | undefined) =>
  !!url?.startsWith(DEAD_PREFIX)

// 写真がない・リンク切れの芸人とグループにだけ Commons の写真を補う。
// 補えないリンク切れは null にして、壊れた画像の代わりに空の枠を出す
export const mergeCommonsPhotos = (db: Db, dump: CommonsPhotosDump): Db => {
  const fill = <T extends { id: string; photo_url?: string | null }>(
    kind: "p" | "g",
    e: T
  ): T =>
    e.photo_url && !isDeadPhoto(e.photo_url)
      ? e
      : { ...e, photo_url: dump.nodes[`${kind}:${e.id}`]?.photo ?? null }
  return {
    ...db,
    people: db.people.map((p) => fill("p", p)),
    groups: db.groups.map((g) => fill("g", g)),
  }
}

// 表示中の写真が Commons のものなら、そのクレジット
export const photoCreditOf = (
  dump: CommonsPhotosDump,
  nodeId: string,
  photo: string | null | undefined
): PhotoCredit | undefined => {
  const hit = dump.nodes[nodeId]
  if (!hit || hit.photo !== photo) return undefined
  const { page, author, license, license_url } = hit
  return { page, author, license, license_url }
}
