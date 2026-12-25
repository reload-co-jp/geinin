// 「アメトーーク！」の放送回（テーマ・放送日・出演者）を WEBザテレビジョンの放送内容一覧から集める。
//   npx tsx scripts/collect-ametalk.ts [--all]
// 取り込むのは題名・放送日・出演者名・ページの URL だけ。番組内容の文章は保存しない
// （1回に複数のテーマがあるときに、どのテーマの出演者かを名前で見分けるためだけに読む）。
// 1秒1リクエスト。既定では登録済みの回が出てきたところで止まり、--all で全ページを読み直す
import { existsSync, readFileSync, writeFileSync } from "node:fs"
import { parsePlots, type AmetalkDump } from "../lib/ametalk"

const OUT = "data/ametalk.json"
const PROGRAMS = ["0000805575", "0000912586"]
const all = process.argv.includes("--all")

const old: AmetalkDump = existsSync(OUT)
  ? JSON.parse(readFileSync(OUT, "utf8"))
  : { fetched_at: "", episodes: [] }
const byUrl = new Map(old.episodes.map((e) => [e.url, e]))

for (const program of PROGRAMS)
  for (let page = 1; ; page++) {
    const res = await fetch(
      `https://thetv.jp/program/${program}/plot/${page > 1 ? `p${page}/` : ""}`,
      {
        headers: { "User-Agent": "fact-extraction-script (1 req/s)" },
      }
    )
    await new Promise((r) => setTimeout(r, 1000))
    // 最後のページの次は 404
    if (page > 1 && res.status === 404) break
    if (!res.ok) throw new Error(`${program} p${page}: ${res.status}`)
    const episodes = parsePlots(await res.text())
    const fresh = episodes.filter((e) => !byUrl.has(e.url))
    console.log(program, page, episodes.length, fresh.length)
    for (const e of episodes) byUrl.set(e.url, e)
    if (!episodes.length || (!all && !fresh.length)) break
  }

const dump: AmetalkDump = {
  fetched_at: new Date().toISOString().slice(0, 10),
  episodes: [...byUrl.values()].toSorted(
    (a, b) =>
      (a.date < b.date ? 1 : a.date > b.date ? -1 : 0) ||
      (a.url < b.url ? -1 : 1)
  ),
}
writeFileSync(OUT, `${JSON.stringify(dump, null, 2)}\n`)
