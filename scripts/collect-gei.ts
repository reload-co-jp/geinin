// 芸の種類（漫才・コント・モノマネなど）が分かる語を日本語版 Wikipedia から集め、data/gei-wiki.json に保存する。
// 取り出すのは基礎情報の芸風・ネタ作成者の欄と、記事冒頭の肩書きの語だけ。本文は転載しない。
// 対象は data/wiki-profiles.json で記事が見つかっている芸人・グループ。50件ずつ、2秒に1リクエスト。
//   npx tsx scripts/collect-gei.ts
import { readFileSync, writeFileSync } from "node:fs"
import { extractGei, type GeiWikiDump } from "@/lib/gei"
import type { WikiProfileDump } from "@/lib/wiki-profiles"
import { fetchPages } from "./wikipedia"

const OUT = new URL("../data/gei-wiki.json", import.meta.url)
const { nodes } = JSON.parse(
  readFileSync(new URL("../data/wiki-profiles.json", import.meta.url), "utf8")
) as WikiProfileDump

const found = Object.entries(nodes).flatMap(([id, p]) =>
  p ? [{ id, title: p.title }] : []
)
const pages = await fetchPages([...new Set(found.map((f) => f.title))], true)
const dump: GeiWikiDump = {
  fetched_at: new Date().toLocaleDateString("sv-SE", {
    timeZone: "Asia/Tokyo",
  }),
  nodes: Object.fromEntries(
    found.flatMap(({ id, title }) => {
      const gei = extractGei(pages.get(title)?.content ?? "")
      return Object.keys(gei).length ? [[id, { title, ...gei }]] : []
    })
  ),
}
writeFileSync(OUT, `${JSON.stringify(dump, null, 2)}\n`)
console.log(
  `${found.length}件中、芸の種類が分かったのは${Object.keys(dump.nodes).length}件`
)
