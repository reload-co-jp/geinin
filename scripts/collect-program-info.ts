// テレビ番組の放送局・放送期間・司会者などを日本語版 Wikipedia の番組記事の基礎情報（Infobox）で調べ、
// data/program-info.json に保存する。事実項目だけを取り出し、本文は転載しない。
// 対象は data/programs.json で2組以上が出演する番組（番組ページのある番組）。
// 該当なしも記録し、再実行時は未調査の番組だけを調べる。--all で全件を取り直す。
//   npx tsx scripts/collect-program-info.ts [--all]
import { existsSync, readFileSync, writeFileSync } from "node:fs"
import programs from "@/data/programs.json"
import {
  isSameProgram,
  parseProgramInfo,
  type ProgramInfoDump,
} from "@/lib/program-info"
import type { ProgramsDump } from "@/lib/programs"
import { fetchPages, type Page } from "./wikipedia"

const OUT = new URL("../data/program-info.json", import.meta.url)
const all = process.argv.includes("--all")

const dump: ProgramInfoDump =
  !all && existsSync(OUT)
    ? JSON.parse(readFileSync(OUT, "utf8"))
    : { fetched_at: "", programs: {}, none: [] }
const done = new Set([...Object.keys(dump.programs), ...dump.none])

const count = new Map<string, number>()
for (const { items } of Object.values((programs as ProgramsDump).nodes))
  for (const p of items) count.set(p.title, (count.get(p.title) ?? 0) + 1)
// 記事名に使えない文字を含む番組名は調べられない
const targets = [...count]
  .filter(([t, n]) => n >= 2 && !done.has(t) && !/[[\]{}|<>#]/.test(t))
  .map(([t]) => t)

// 長い番組名が続くと URL が長すぎて 414 になるので、URL にしたときの長さで区切る
const MAX_URL_CHARS = 5500
const chunksOf = (titles: string[]) => {
  const chunks: string[][] = [[]]
  let size = 0
  for (const t of titles) {
    const n = encodeURIComponent(`${t}|`).length
    if (size + n > MAX_URL_CHARS) {
      chunks.push([])
      size = 0
    }
    chunks.at(-1)!.push(t)
    size += n
  }
  return chunks
}

const lookUp = async (titles: string[], suffix = "") => {
  const pages = new Map<string, Page | undefined>()
  for (const chunk of chunksOf(titles.map((t) => t + suffix)))
    for (const [k, v] of await fetchPages(chunk, true)) pages.set(k, v)
  return titles.filter((t) => {
    const page = pages.get(t + suffix)
    if (!page || page.missing || !isSameProgram(t, page.title)) return true
    const facts = parseProgramInfo(page.title, page.content)
    if (facts) dump.programs[t] = facts
    return !facts
  })
}

console.log(`${targets.length}件を調査`)
for (let i = 0; i < targets.length; i += 50) {
  // 「リンカーン」のように別の意味の記事があるときは「リンカーン (テレビ番組)」で引き直す
  const rest = await lookUp(targets.slice(i, i + 50))
  if (rest.length) dump.none.push(...(await lookUp(rest, " (テレビ番組)")))
  dump.fetched_at = new Date().toLocaleDateString("sv-SE", {
    timeZone: "Asia/Tokyo",
  })
  writeFileSync(OUT, `${JSON.stringify(dump, null, 2)}\n`)
  console.log(`${Math.min(i + 50, targets.length)}/${targets.length}`)
}
