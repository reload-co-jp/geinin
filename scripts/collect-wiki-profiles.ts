// 芸人・グループの基礎情報を日本語版 Wikipedia の Infobox から集め、data/wiki-profiles.json に保存する。
// 取り出すのは生年月日・没年月日・出身地の都道府県・養成所と期・師匠（リンク先の記事名）・結成年・解散年だけ。本文は転載しない。
// 記事が見つからなかったノードも null で記録し、再実行時は未調査のノードだけを調べる。50件ずつ、2秒に1リクエスト。
//   npx tsx scripts/collect-wiki-profiles.ts [--limit 件数] [--recheck [--offset 件数]]
// --recheck は記事なし（null）と記録した芸人個人も調べ直す（判定条件を直したとき用）。
// --refresh は記事が見つかっている芸人個人の記事を記録済みの記事名で取り直し、出身地だけを書き足す
// （ほかの項目は取り出し方の変更で所属等が変わらないよう、記録済みの値のまま）。
// 途中で止まったら、ログの「続きは --offset n」の n を渡すと続きから調べる（n は全ノード中の位置）
import { existsSync, readFileSync, writeFileSync } from "node:fs"
import { extractProfile, type WikiProfileDump } from "@/lib/wiki-profiles"
import { fetchPages, findArticles, wikiTargets } from "./wikipedia"

const OUT = new URL("../data/wiki-profiles.json", import.meta.url)
const limitArg = process.argv.indexOf("--limit")
const LIMIT =
  limitArg >= 0 ? Number(process.argv[limitArg + 1]) : Number.POSITIVE_INFINITY

const dump: WikiProfileDump = existsSync(OUT)
  ? JSON.parse(readFileSync(OUT, "utf8"))
  : { fetched_at: "", nodes: {} }

const RECHECK = process.argv.includes("--recheck")
const offsetArg = process.argv.indexOf("--offset")
const OFFSET = offsetArg >= 0 ? Number(process.argv[offsetArg + 1]) : 0
const all = wikiTargets()
const position = new Map(all.map((t, i) => [t.id, i]))
const targets = all
  .filter(
    (t, i) =>
      i >= OFFSET &&
      (!(t.id in dump.nodes) ||
        (RECHECK && !t.isGroup && dump.nodes[t.id] === null))
  )
  .slice(0, LIMIT)

const save = () => {
  dump.fetched_at = new Date().toLocaleDateString("sv-SE", {
    timeZone: "Asia/Tokyo",
  })
  // キー順を固定して差分を小さくする
  dump.nodes = Object.fromEntries(
    Object.entries(dump.nodes).sort(([a], [b]) => (a < b ? -1 : 1))
  )
  writeFileSync(OUT, `${JSON.stringify(dump, null, 2)}\n`)
}

if (process.argv.includes("--refresh")) {
  const found = Object.entries(dump.nodes).filter(
    (e): e is [string, NonNullable<(typeof e)[1]>] =>
      !!e[1] && e[0].startsWith("p:")
  )
  console.log(`${found.length}件を取り直し`)
  for (let i = 0; i < found.length; i += 50) {
    const batch = found.slice(i, i + 50)
    const pages = await fetchPages(batch.map(([, p]) => p.title))
    for (const [id, p] of batch) {
      const page = pages.get(p.title)
      if (!page || page.missing) continue
      const { birthplace } = extractProfile(page.content, p.title, false)
      if (birthplace) dump.nodes[id] = { ...p, birthplace }
    }
    save()
    console.log(`${Math.min(i + 50, found.length)}/${found.length}`)
  }
  process.exit(0)
}

console.log(`${targets.length}件を調査`)
let hits = 0
for (let i = 0; i < targets.length; i += 50) {
  const batch = targets.slice(i, i + 50)
  const found = await findArticles(batch)
  for (const t of batch) {
    const page = found.get(t.id)
    dump.nodes[t.id] = page
      ? extractProfile(page.content, page.title, t.isGroup)
      : null
    if (page) hits++
  }
  save()
  console.log(
    `${Math.min(i + 50, targets.length)}/${targets.length}（記事あり ${hits}、続きは --offset ${position.get(batch.at(-1)!.id)! + 1}）`
  )
}
