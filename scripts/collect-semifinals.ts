// 賞レースの準決勝進出者を、保存したお笑いナタリーの大会ページから読み取り data/semifinals.json に書く。
// 実行: npx tsx scripts/collect-semifinals.ts <HTML を置いたディレクトリ>
// ナタリーは自動取得に人間確認を求めるので、このスクリプトからは取得しない。
// ブラウザで https://natalie.mu/owarai/award/<大会>/<年> を開き、<大会>-<年>.html の名前で保存する
// （大会は m-1gp / king-of-conte / r-1gp）。HTML のある年だけを置き換え、ほかの年は残す。
// 取り込むのは名前だけ。M-1 の2015年以降は公式サイトの記録（data/m1-prelims.json）があるので使わない
import { existsSync, readFileSync, statSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { parseSemifinalists, type SemifinalsDump } from "@/lib/semifinals"

const OUT = "data/semifinals.json"
const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i)

const dir = process.argv[2]
if (!dir) throw new Error("HTML を置いたディレクトリを指定する")
const thisYear = new Date().getFullYear()

const TARGETS: { competition: string; slug: string; years: number[] }[] = [
  {
    competition: "M-1グランプリ",
    slug: "m-1gp",
    years: range(2001, 2010),
  },
  {
    competition: "キングオブコント",
    slug: "king-of-conte",
    years: range(2008, thisYear),
  },
  {
    competition: "R-1グランプリ",
    slug: "r-1gp",
    // 第2回は公式サイト・当サイトとも2004年（決勝の開催年）、ナタリーは2003年の扱い
    years: [2002, ...range(2004, thisYear)],
  },
]

// 公式サイト（archive.king-of-conte.com・r-1gp.com/archive）の発表と照合して見つかった、ナタリーの掲載漏れ・取り違え
const FIXES: Record<string, { add?: string[]; remove?: string[] }> = {
  "キングオブコント 2018": {
    add: ["やさしいズ", "や団", "ロビンフット", "わらふぢなるお"],
  },
  "キングオブコント 2022": { add: ["いぬ"] },
  "キングオブコント 2025": {
    add: ["ジェラードン"],
    remove: ["スクールゾーン"],
  },
  "R-1グランプリ 2004": {
    add: [
      "錦笑亭満堂",
      "田上よしえ",
      "長州小力",
      "波田陽区",
      "南野やじ",
      "名刀長塚",
    ],
  },
  "R-1グランプリ 2007": { add: ["チュートリアル徳井"] },
  "R-1グランプリ 2010": { add: ["ヤナギブソン"] },
  "R-1グランプリ 2011": { add: ["くじら"] },
}

const load = (): SemifinalsDump => {
  try {
    return JSON.parse(readFileSync(OUT, "utf8"))
  } catch {
    return { fetched_at: null, events: [] }
  }
}
const prev = load()
const events = new Map(
  prev.events.map((e) => [`${e.competition} ${e.year}`, e])
)
let fetchedAt = prev.fetched_at
for (const { competition, slug, years } of TARGETS)
  for (const year of years) {
    const pageYear = slug === "r-1gp" && year === 2004 ? 2003 : year
    const file = join(dir, `${slug}-${pageYear}.html`)
    if (!existsSync(file)) continue
    const saved = statSync(file).mtime.toLocaleDateString("sv-SE", {
      timeZone: "Asia/Tokyo",
    })
    if (!fetchedAt || saved > fetchedAt) fetchedAt = saved
    const source_url = `https://natalie.mu/owarai/award/${slug}/${pageYear}`
    const fix = FIXES[`${competition} ${year}`]
    const names = [
      ...new Set([
        ...parseSemifinalists(readFileSync(file, "utf8")).filter(
          (n) => !fix?.remove?.includes(n)
        ),
        ...(fix?.add ?? []),
      ]),
    ]
    console.log(`${competition} ${year}: ${names.length}`)
    if (names.length)
      events.set(`${competition} ${year}`, {
        competition,
        year,
        source_url,
        names,
      })
  }

const order = TARGETS.map((t) => t.competition)
const sorted = [...events.values()].toSorted(
  (a, b) =>
    order.indexOf(a.competition) - order.indexOf(b.competition) ||
    a.year - b.year
)
writeFileSync(
  OUT,
  `${JSON.stringify({ fetched_at: fetchedAt, events: sorted }, null, 2)}\n`
)
