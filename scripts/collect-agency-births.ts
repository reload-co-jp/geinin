// 吉本以外の事務所公式サイトの詳細ページから、芸人の生年月日だけを読み取り data/agency-births.json に保存する。
// 生年月日が未登録の芸人がいるページだけを調べる。取得済みのページは再実行時に飛ばす。事務所ごとに1秒1リクエスト。
//   npx tsx scripts/collect-agency-births.ts [事務所ID ...]
import { existsSync, readFileSync, writeFileSync } from "node:fs"
import agencies from "@/data/agencies.json"
import { db } from "@/lib/db"
import {
  parseBirths,
  sourceId,
  type AgencyBirthsDump,
  type AgencyTalent,
} from "@/lib/agencies"

const OUT = new URL("../data/agency-births.json", import.meta.url)
const WAIT_MS = 1000
const only = process.argv.slice(2).filter((a) => !a.startsWith("-"))

const dump: AgencyBirthsDump = existsSync(OUT)
  ? JSON.parse(readFileSync(OUT, "utf8"))
  : { fetched_at: "", pages: {} }

const key = (s: string) => s.normalize("NFKC").replace(/[\s・]/g, "")
const full = (d: string | null) => /^\d{4}-\d{2}-\d{2}$/.test(d ?? "")
const bySource = Map.groupBy(
  db.people.flatMap((p) => p.source_ids.map((s) => [s, p] as const)),
  ([s]) => s
)
const talents = (agencies.talents as AgencyTalent[]).filter(
  (t) =>
    !t.url.startsWith("https://www.m-1gp.com/") &&
    !(t.url in dump.pages) &&
    (!only.length || only.includes(t.agency)) &&
    (bySource.get(sourceId(t)) ?? []).some(([, p]) => !full(p.birth_date))
)

const save = () => {
  dump.fetched_at = new Date().toLocaleDateString("sv-SE", {
    timeZone: "Asia/Tokyo",
  })
  dump.pages = Object.fromEntries(
    Object.entries(dump.pages).sort(([a], [b]) => (a < b ? -1 : 1))
  )
  writeFileSync(OUT, `${JSON.stringify(dump, null, 2)}\n`)
}

console.log(`${talents.length}件を調査`)
let found = 0
const run = async (ts: AgencyTalent[]) => {
  for (const t of ts) {
    const members = (t.members ?? []).filter((m) => key(m.name) !== key(t.name))
    const names = members.length ? members.map((m) => m.name) : [t.name]
    try {
      const res = await fetch(t.url, {
        headers: {
          "User-Agent": "geinin-db importer (fact extraction, 1 req/s)",
        },
      })
      if (res.ok) {
        const births = parseBirths(await res.text(), names)
        dump.pages[t.url] = births
        found += Object.keys(births).length
      } else if (res.status === 404) dump.pages[t.url] = null
      else console.warn(`${t.url} HTTP ${res.status}`)
    } catch (e) {
      console.warn(`${t.url} ${(e as Error).message}`)
    }
    await new Promise((r) => setTimeout(r, WAIT_MS))
  }
  save()
  console.log(`${ts[0].agency} 完了（累計 ${found}人）`)
}
await Promise.all([...Map.groupBy(talents, (t) => t.agency).values()].map(run))
save()
