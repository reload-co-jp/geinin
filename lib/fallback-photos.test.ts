import { existsSync } from "node:fs"
import { describe, expect, it } from "vitest"
import commons from "@/data/commons-photos.json"
import vip from "@/data/vip-photos.json"
import {
  mergeFallbackPhotos,
  photoCreditOf,
  type FallbackPhotosDump,
} from "@/lib/fallback-photos"
import { graph } from "@/lib/db"
import type { Db } from "@/lib/types"

const DEAD = "https://profile.yoshimoto.co.jp/assets/data/profile/1/a.jpg"
const credit = {
  page: "https://commons.wikimedia.org/wiki/File:A.jpg",
  author: "A",
  license: "CC BY 4.0",
  license_url: null,
}
const sample: FallbackPhotosDump = {
  fetched_at: "2026-12-28",
  nodes: {
    "p:none": { photo: "/none.webp", ...credit },
    "p:dead": { photo: "/dead.webp", ...credit },
    "p:ok": { photo: "/other.webp", ...credit },
  },
}

describe("mergeFallbackPhotos", () => {
  const db = {
    people: [
      { id: "none" },
      { id: "dead", photo_url: DEAD },
      { id: "ok", photo_url: "/official.webp" },
      { id: "unknown", photo_url: DEAD },
    ],
    groups: [],
  } as unknown as Db

  it("写真がない・リンク切れのときだけ補い、公式の写真は変えない", () => {
    expect(
      mergeFallbackPhotos(db, [sample]).people.map((p) => p.photo_url)
    ).toEqual(["/none.webp", "/dead.webp", "/official.webp", null])
  })

  it("クレジットは Commons の写真を表示しているときだけ返す", () => {
    expect(photoCreditOf([sample], "p:none", "/none.webp")).toEqual(credit)
    expect(photoCreditOf([sample], "p:ok", "/official.webp")).toBeUndefined()
  })
})

describe("data/commons-photos.json・vip-photos.json", () => {
  it("登録のある芸人・グループを指し、画像ファイルがある", () => {
    const broken = [
      ...Object.entries((commons as FallbackPhotosDump).nodes),
      ...Object.entries((vip as FallbackPhotosDump).nodes),
    ].filter(
      ([id, p]) => !graph.nodes.has(id) || !existsSync(`public${p.photo}`)
    )
    expect(broken).toEqual([])
  })
})

describe("登録データの写真", () => {
  it("リンク切れの写真を参照しない", () => {
    const broken = [...graph.nodes.values()].filter(
      (n) =>
        n.photo &&
        (n.photo.startsWith("http") ||
          !existsSync(`public${decodeURIComponent(n.photo)}`))
    )
    expect(broken.map((n) => `${n.id} ${n.photo}`)).toEqual([])
  })
})
