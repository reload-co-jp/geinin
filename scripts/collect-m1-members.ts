// M-1グランプリ公式サイトのコンビ番号ページから、メンバーの名前・フリガナ・生年月日だけを集め data/m1-members.json に保存する。
// 生年月日が未登録の芸人がいる組のページだけを調べる。取得済みのページは再実行時に飛ばす。1秒1リクエスト。
//   npx tsx scripts/collect-m1-members.ts [--limit 件数]
import { existsSync, readFileSync, writeFileSync } from "node:fs"
import agencies from "@/data/agencies.json"
import m1Formation from "@/data/m1-formation.json"
import m1Prelims from "@/data/m1-prelims.json"
import { db } from "@/lib/db"
import { parseM1Members, resolver, type M1MembersDump } from "@/lib/m1"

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
const missing = (url: string, name: string) => {
  const e = find(url, name)
  if (!e) return false
  if (!("group_type" in e)) return !full(e.birth_date)
  const ids = new Set(
    db.memberships.filter((m) => m.group_id === e.id).map((m) => m.person_id)
  )
  return db.people.some((p) => ids.has(p.id) && !full(p.birth_date))
}
const targets = [...urls]
  .filter(([url, name]) => !(url in dump.pages) && missing(url, name))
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
    } else if (res.status === 404) dump.pages[url] = null
    else console.warn(`${url} HTTP ${res.status}`)
  } catch (e) {
    console.warn(`${url} ${(e as Error).message}`)
  }
  if (i % 50 === 49) {
    save()
    console.log(`${i + 1}/${targets.length}（生年月日 ${births}人）`)
  }
  await new Promise((r) => setTimeout(r, WAIT_MS))
}
save()
console.log(`完了（生年月日 ${births}人）`)
