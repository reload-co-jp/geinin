// 調べた事実を1件ずつ並べる特集記事の共通の形。
// 芸人・組は登録済みなら id（p: / g:）で書き、名前は登録データから引く。未登録なら名前をそのまま書く
import { groupById, personById } from "@/lib/db"

export type Entry = {
  name: string
  // 個別ページがあれば、その URL
  href?: string
  // 個別ページへのリンクの文言。省くと「（名前）の年表と作品を見る」
  more?: string
  who: string[]
  // 時期や現在の状態など、名前の下に小さく出す
  meta: string
  body: string
  // [媒体名など, URL]
  sources: [string, string][]
}
export type FeatureSection = {
  id: string
  title: string
  lead?: string
  entries: Entry[]
}
export type Feature = {
  href: string
  title: string
  // パンくずと入口に出す短い名前
  label: string
  description: string
  published: string
  lead: string
  points: string[]
  sections: FeatureSection[]
  notes: string[]
  related: [string, string][]
}

const isId = (s: string) => /^[pg]:/.test(s)

export const resolve = (s: string): { id: string | null; name: string } => {
  if (!isId(s)) return { id: null, name: s }
  const key = s.slice(2)
  const name = (s.startsWith("p:") ? personById : groupById).get(key)?.name
  if (!name) throw new Error(`特集記事の id が未登録: ${s}`)
  return { id: s, name }
}

export const featureMetadata = (
  f: Pick<Feature, "href" | "title" | "description" | "published">
) => ({
  title: f.title,
  description: f.description,
  alternates: { canonical: f.href },
  openGraph: {
    title: f.title,
    description: f.description,
    type: "article" as const,
    url: f.href,
    publishedTime: f.published,
  },
  twitter: { title: f.title, description: f.description },
})
