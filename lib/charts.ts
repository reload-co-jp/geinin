import { STAGE_ORDER } from "@/lib/m1"
import { rankLabel, raceSlugs } from "@/lib/graph"
import type { LatestArticle } from "@/lib/latest"
import type { NewsEntry } from "@/lib/news"
import type { NodeInfo } from "@/lib/node-info"
import type { Program } from "@/lib/programs"

// 詳細ページ・まとめページのグラフに渡す数値の組み立て（描画は components/charts.tsx）

// 縦軸の段階。敗者復活戦は準決勝で敗れた組の再挑戦なので準決勝と同じ高さにする
export const LEVELS = [...STAGE_ORDER.filter((s) => s !== "敗者復活戦"), "優勝"]
const levelOf = (r: { stage: string; rank: number | null }) =>
  r.stage === "決勝" && r.rank === 1
    ? LEVELS.indexOf("優勝")
    : LEVELS.indexOf(r.stage === "敗者復活戦" ? "準決勝" : r.stage)

export type RacePoint = {
  year: number
  level: number
  // 「準決勝」「決勝 3位」「優勝」
  label: string
  via: string | null
}
export type RaceSeries = {
  competition: string
  // 続けて出場した年ごとの区切り。記録の無い開催をまたぐ年は線で結ばない
  runs: RacePoint[][]
}

// 大会ごとの到達段階の推移。2年以上の記録があり、1回戦だけではない大会に限る。
// held は大会が開かれた年（開催の無い年は途切れとみなさない）
export const raceSeries = (
  results: NodeInfo["results"],
  held: (competition: string) => number[]
): RaceSeries[] =>
  Object.keys(raceSlugs).flatMap((competition) => {
    const best = new Map<number, RacePoint>()
    for (const r of results) {
      const level = levelOf(r)
      if (r.competition !== competition || level < 0) continue
      const found = best.get(r.year)
      const label =
        r.stage === "決勝"
          ? r.rank === 1
            ? "優勝"
            : `決勝 ${rankLabel(r.rank)}`.trim()
          : r.stage
      if (!found || level > found.level)
        best.set(r.year, { year: r.year, level, label, via: r.via })
    }
    const points = [...best.values()].toSorted((a, b) => a.year - b.year)
    if (points.length < 2 || points.every((p) => p.level === 0)) return []
    const years = held(competition)
    const runs: RacePoint[][] = []
    for (const p of points) {
      const prev = runs.at(-1)?.at(-1)
      if (prev && !years.some((y) => y > prev.year && y < p.year))
        runs.at(-1)!.push(p)
      else runs.push([p])
    }
    return [{ competition, runs }]
  })

const DASH = "[-‐–—−〜～]"
const RANGE = new RegExp(`${DASH}\\s*$`)
const OPEN = new RegExp(`^[^、,・]*?${DASH}\\s*(?:現在|[、,]|$)`)

// 番組の注記（「フジテレビ、2018年4月 - 2023年9月」）から、出演した年を読み取る。
// 出演中の番組は until（取得した年）まで続いているとみなす。時期の記載が無ければ空
export const yearsOfProgram = (
  { note, status }: Pick<Program, "note" | "status">,
  until: number
): number[] => {
  const found = [
    ...(note ?? "").matchAll(
      /(?<!\d)(?:19|20)\d{2}(?=年|\s*[-–〜～]\s*\d{4}年)/g
    ),
  ]
  const years = new Set<number>()
  found.forEach((m, i) => {
    const year = Number(m[0])
    const next = found[i + 1]
    const between = note!.slice(m.index + 4, next?.index)
    const last =
      next && RANGE.test(between)
        ? Number(next[0])
        : !next && status === "current" && OPEN.test(between)
          ? until
          : year
    for (let y = year; y <= Math.min(Math.max(year, last), until); y++)
      years.add(y)
  })
  return [...years].toSorted((a, b) => a - b)
}

export type Count = { key: string; count: number }

// 年ごとの出演番組数。最初に記載のある年から until まで、0件の年も並べる
export const programYears = (
  programs: Pick<Program, "note" | "status">[],
  until: number
) => {
  const each = programs
    .map((p) => yearsOfProgram(p, until))
    .filter((ys) => ys.length)
  const counts = new Map<number, number>()
  for (const y of each.flat()) counts.set(y, (counts.get(y) ?? 0) + 1)
  const from = Math.min(...counts.keys())
  return {
    // 時期の分かった番組の件数
    dated: each.length,
    years: counts.size
      ? Array.from({ length: until - from + 1 }, (_, i): Count => ({
          key: String(from + i),
          count: counts.get(from + i) ?? 0,
        }))
      : [],
  }
}

const MONTHS = 12
const monthIndex = (d: string) => +d.slice(0, 4) * 12 + +d.slice(5, 7) - 1
const monthKey = (i: number) =>
  `${Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, "0")}`

// 記事をもれなく保存できている月（直近12か月まで、古い順）。初回の取得は新しい記事だけを
// 十数件で打ち切っているので、最も古い記事の月とそれより前は「無い」のか「未保存」か分からず除く
export const newsCoverage = (entry: NewsEntry): string[] => {
  const times = entry.items
    .map((a) => new Date(a.pubDate).getTime())
    .filter((t) => !isNaN(t))
  if (!times.length) return []
  const end = monthIndex(entry.fetched_at)
  const oldest = monthIndex(new Date(Math.min(...times)).toISOString())
  const from = Math.max(oldest + 1, end - MONTHS + 1)
  return Array.from({ length: Math.max(0, end - from + 1) }, (_, i) =>
    monthKey(from + i)
  )
}

export const newsMonths = (
  months: string[],
  articles: Pick<LatestArticle, "date">[]
): Count[] =>
  months.map((key) => ({
    key,
    count: articles.filter((a) => a.date.startsWith(key)).length,
  }))
