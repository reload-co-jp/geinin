// メンバーが1人も登録されていないコンビ・グループについて、日本語版 Wikipedia の
// Infobox のメンバー欄を data/wiki-profiles.json に書き足す。
// 「和牛」のように記事名がお笑い以外の記事（曖昧さ回避ではない）に当たるものも拾えるよう、
// 「(お笑いコンビ)」等を付けた記事名も必ず試す。50件ずつ、2秒に1リクエスト。
//   npx tsx scripts/collect-wiki-members.ts
import { readFileSync, writeFileSync } from "node:fs"
import { db, membersOfGroup } from "@/lib/db"
import { extractProfile, type WikiProfileDump } from "@/lib/wiki-profiles"
import {
  fetchPages,
  GROUP_SUFFIXES,
  matchesTarget,
  wikiTargets,
  type Page,
} from "./wikipedia"

const OUT = new URL("../data/wiki-profiles.json", import.meta.url)
const dump: WikiProfileDump = JSON.parse(readFileSync(OUT, "utf8"))

const targets = wikiTargets().filter(
  (t) =>
    t.isGroup &&
    !membersOfGroup.has(t.id.slice(2)) &&
    !dump.nodes[t.id]?.members?.length
)
const groupById = new Map(db.groups.map((g) => [g.id, g]))

console.log(`${targets.length}件を調査`)
let hits = 0
for (let i = 0; i < targets.length; i += 50) {
  const batch = targets.slice(i, i + 50)
  const names = batch.flatMap((t) => [
    t.name,
    ...GROUP_SUFFIXES.map((s) => `${t.name} ${s}`),
  ])
  const pages = await fetchPages([...new Set(names)])
  for (const t of batch) {
    const page = [t.name, ...GROUP_SUFFIXES.map((s) => `${t.name} ${s}`)]
      .map((n) => pages.get(n))
      .find(
        (p): p is Page =>
          !!p &&
          !p.missing &&
          matchesTarget(p.content, t) &&
          /^\s*\|\s*メンバー\s*=/m.test(p.content)
      )
    if (!page) continue
    const found = extractProfile(page.content, page.title, true)
    if (!found.members?.length) continue
    hits++
    const prev = dump.nodes[t.id]
    // 既に別の記事で調べたノードは、同じ記事のときだけメンバーを足す
    if (prev && prev.title !== page.title) continue
    dump.nodes[t.id] = { ...found, ...prev, members: found.members }
    console.log(
      `${groupById.get(t.id.slice(2))?.name}: ${found.members.join("・")}`
    )
  }
  writeFileSync(OUT, `${JSON.stringify(dump, null, 2)}\n`)
}
console.log(`メンバー欄あり ${hits}件`)

// 記事の分かっている芸人について、コンビ名欄を書き足す
const people = Object.entries(dump.nodes).filter(
  ([id, p]) => id.startsWith("p:") && p && !p.groups
)
console.log(`芸人 ${people.length}件のコンビ名欄を調査`)
const titles = [...new Set(people.map(([, p]) => p!.title))]
const articles = await fetchPages(titles)
let linked = 0
for (const [id, p] of people) {
  const page = articles.get(p!.title)
  if (!page || page.missing) continue
  const { groups } = extractProfile(page.content, page.title, false)
  if (!groups?.length) continue
  dump.nodes[id] = { ...p!, groups }
  linked++
}
writeFileSync(OUT, `${JSON.stringify(dump, null, 2)}\n`)
console.log(`コンビ名欄あり ${linked}件`)
