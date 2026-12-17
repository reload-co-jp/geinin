// M-1グランプリ公式サイトのコンビ番号ページから、メンバーの名前・フリガナ・生年月日・出身地だけを集め data/m1-members.json に保存する。
// 生年月日か出身地が未登録の芸人がいる組のページだけを調べる。取得済みのページは再実行時に飛ばす
// （出身欄を読む前に取得したページは取り直す）。1秒1リクエスト。
//   npx tsx scripts/collect-m1-members.ts [--limit 件数]
import { existsSync, readFileSync, writeFileSync } from "node:fs"
import agencies from "@/data/agencies.json"
import m1Formation from "@/data/m1-formation.json"
import m1Prelims from "@/data/m1-prelims.json"
import { db } from "@/lib/db"
import { parseM1Members, resolver, type M1MembersDump } from "@/lib/m1"
import type { Person } from "@/lib/types"

const OUT = new URL("../data/m1-members.json", import.meta.url)
const WAIT_MS = 1000
const limitArg = process.argv.indexOf("--limit")
const LIMIT =
  limitArg >= 0 ? Number(process.argv[limitArg + 1]) : Number.POSITIVE_INFINITY

const dump: M1MembersDump = existsSync(OUT)
  ? JSON.parse(readFileSync(OUT, "utf8"))
  : { fetched_at: "", pages: {} }

// コンビ番号ページの URL → 一覧に載っていた名前
const urls = new Map<string, string>()
for (const t of agencies.talents)
  if (t.url.startsWith("https://www.m-1gp.com/")) urls.set(t.url, t.name)
for (const [url, v] of Object.entries(m1Formation.formed))
  urls.set(url, typeof v === "number" ? "" : v.name)
for (const r of m1Prelims.results) urls.set(r.url, r.name)

const find = resolver(db)
const full = (d: string | null) => /^\d{4}-\d{2}-\d{2}$/.test(d ?? "")
const lacks = (p: Person) => !full(p.birth_date) || !p.birthplace
const missing = (url: string, name: string) => {
  const e = find(url, name)
  if (!e) return false
  if (!("group_type" in e)) return lacks(e)
  const ids = new Set(
    db.memberships.filter((m) => m.group_id === e.id).map((m) => m.person_id)
  )
  return db.people.some((p) => ids.has(p.id) && lacks(p))
}
const stale = (url: string) =>
  !(url in dump.pages) ||
  !!dump.pages[url]?.members.some((m) => m.from === undefined)
const targets = [...urls]
  .filter(([url, name]) => stale(url) && missing(url, name))
  .slice(0, LIMIT)

const save = () => {
  dump.fetched_at = new Date().toLocaleDateString("sv-SE", {
    timeZone: "Asia/Tokyo",
  })
  dump.pages = Object.fromEntries(
    Object.entries(dump.pages).sort(([a], [b]) => (a < b ? -1 : 1))
  )
  writeFileSync(OUT, `${JSON.stringify(dump, null, 2)}\n`)
}

console.log(`${targets.length}件を調査`)
let births = 0
let places = 0
for (const [i, [url, name]] of targets.entries()) {
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": "geinin-db importer (fact extraction, 1 req/s)",
      },
    })
    if (res.ok) {
      const members = parseM1Members(await res.text())
      dump.pages[url] = { name, members }
      births += members.filter((m) => m.birth).length
      places += members.filter((m) => m.from).length
    } else if (res.status === 404) dump.pages[url] = null
    else console.warn(`${url} HTTP ${res.status}`)
  } catch (e) {
    console.warn(`${url} ${(e as Error).message}`)
  }
  if (i % 50 === 49) {
    save()
    console.log(
      `${i + 1}/${targets.length}（生年月日 ${births}人・出身地 ${places}人）`
    )
  }
  await new Promise((r) => setTimeout(r, WAIT_MS))
}
save()
console.log(`完了（生年月日 ${births}人・出身地 ${places}人）`)
