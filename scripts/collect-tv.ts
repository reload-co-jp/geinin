// data/tv-programs.ts の番組の最近・これからの放送回（題名・放送日・局・出演者）を
// WEBザテレビジョンの放送内容一覧から集め、data/tv.json に保存する。
//   npx tsx scripts/collect-tv.ts
// 番組内容の文章は保存しない。1秒1リクエスト（約1分半）。
// 取得に失敗した番組は前回の放送回を残し、ほかの番組だけ更新する（終了コードは 1 になる）
import { existsSync, readFileSync, writeFileSync } from "node:fs"
import { TV_PROGRAMS } from "@/data/tv-programs"
import { daysAgo, parseEpisodes, PAST_DAYS, type TvDump } from "@/lib/tv"

const OUT = new URL("../data/tv.json", import.meta.url)
// デプロイが数日止まっても載せる範囲が欠けないよう、少し長めに残す
const KEEP_DAYS = PAST_DAYS * 2

const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Tokyo" })
const prev: TvDump = existsSync(OUT)
  ? JSON.parse(readFileSync(OUT, "utf8"))
  : { fetched_at: "", program_fetched_at: {}, episodes: [] }

const fetchedAt: Record<string, string> = {}
const episodes: TvDump["episodes"] = []
for (const { id, name } of TV_PROGRAMS) {
  try {
    const res = await fetch(`https://thetv.jp/program/${id}/plot/`, {
      headers: { "User-Agent": "fact-extraction-script (1 req/s)" },
      signal: AbortSignal.timeout(20_000),
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const html = await res.text()
    // 1件も読み取れないときは、ページの作りが変わったとみて前回の分を残す
    const found = parseEpisodes(html, id)
    if (!found.length) throw new Error("放送回を読み取れません")
    episodes.push(...found)
    fetchedAt[id] = today
  } catch (e) {
    console.error(`${name}（${id}）の取得に失敗:`, e)
    episodes.push(...prev.episodes.filter((x) => x.program === id))
    if (prev.program_fetched_at[id]) fetchedAt[id] = prev.program_fetched_at[id]
    process.exitCode = 1
  }
  await new Promise((r) => setTimeout(r, 1000))
}

const dump: TvDump = {
  fetched_at: Object.values(fetchedAt).toSorted()[0] ?? prev.fetched_at,
  program_fetched_at: fetchedAt,
  episodes: episodes
    .filter((e) => e.date >= daysAgo(today, KEEP_DAYS))
    .toSorted(
      (a, b) => b.date.localeCompare(a.date) || a.url.localeCompare(b.url)
    ),
}
writeFileSync(OUT, `${JSON.stringify(dump, null, 2)}\n`)
console.log(`${TV_PROGRAMS.length}番組 ${dump.episodes.length}回を保存しました`)
