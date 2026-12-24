// M-1グランプリ2027 でラストイヤーになるコンビ（特集記事）。
// 結成年は M-1 公式の登録を優先し、無ければ当サイトの登録を使う。出場資格の判定に使われるのは大会側の登録のため
import m1Formation from "@/data/m1-formation.json"
import { db, graph, m1NodeOf, m1Prelims, resultsOf } from "@/lib/db"
import { rankLabel } from "@/lib/graph"
import { M1, stageRank, type M1FormationDump } from "@/lib/m1"

export const HREF = "/tokushu/m1-last-year/"
export const NEXT = 2027
export const LAST = NEXT - 1
// 2026年大会の出場資格は「結成15年以内（2011年1月1日以降の結成）」
export const lastYearOf = (formed: number) => formed + 15
export const formedFor = (year: number) => year - 15
export const TITLE = `M-1グランプリ${NEXT} ラストイヤーのコンビ一覧｜${formedFor(NEXT)}年結成組の成績`

// 同名の別の組や改名前の登録もあるので、最も新しい大会で最も先に進んだときのコンビ番号の結成年を採る
const { formed: formedByUrl } = m1Formation as M1FormationDump
const officialYears = new Map<string, number>()
for (const p of m1Prelims.results.toSorted(
  (a, b) => a.year - b.year || stageRank(a.stage) - stageRank(b.stage)
)) {
  const v = formedByUrl[p.url]
  const id = v && m1NodeOf(p.url, p.name)
  if (id) officialYears.set(id, typeof v === "number" ? v : v.year)
}

const resultsByYear = (id: string) =>
  resultsOf(id).filter((r) => r.competition_name === M1 && r.entrant_id === id)
type Result = ReturnType<typeof resultsByYear>[number]
// 先に進んだ順、同じ段階なら順位の良い順、新しい順
const better = (a: Result, b: Result) =>
  stageRank(b.stage) - stageRank(a.stage) ||
  (a.rank ?? 99) - (b.rank ?? 99) ||
  b.year - a.year
const label = (r: Result) =>
  r.stage === "決勝" && r.rank
    ? r.rank === 1
      ? "優勝"
      : `決勝${rankLabel(r.rank)}`
    : r.stage

export type Act = {
  id: string
  name: string
  photo: string | null
  formed: number
  lastYear: number
  best: Result
  bestLabel: string
  // 2026年大会の結果。不出場は null
  latest: string | null
  latestStage: number
  // 決勝に進んだ年
  finals: number[]
  // 最後に出場した年
  lastEntry: number
}

const acts: Act[] = db.groups
  .flatMap((g) => {
    const id = `g:${g.id}`
    const formed =
      officialYears.get(id) ?? Number(g.formation_date?.slice(0, 4))
    if (!formed || g.dissolution_date || g.activity_status === "disbanded")
      return []
    const rs = resultsByYear(id).toSorted(better)
    if (!rs.length) return []
    const latest = rs.find((r) => r.year === LAST)
    return [
      {
        id,
        name: g.name,
        photo: graph.nodes.get(id)?.photo ?? null,
        formed,
        lastYear: lastYearOf(formed),
        best: rs[0],
        bestLabel: `${label(rs[0])}（${rs[0].year}年）`,
        latest: latest ? label(latest) : null,
        latestStage: latest ? stageRank(latest.stage) : -1,
        finals: [
          ...new Set(rs.filter((r) => r.stage === "決勝").map((r) => r.year)),
        ].toSorted((a, b) => a - b),
        lastEntry: Math.max(...rs.map((r) => r.year)),
      },
    ]
  })
  .toSorted(
    (a, b) => better(a.best, b.best) || a.name.localeCompare(b.name, "ja")
  )

const QUARTER = stageRank("準々決勝")
const SEMI = stageRank("準決勝")
const of = (year: number) => acts.filter((a) => a.lastYear === year)

// 2027年がラストイヤーの組。2026年に出場した組と、していない組（準々決勝以上の経験がある組だけ）
export const next = of(NEXT).filter((a) => a.latest)
export const absent = of(NEXT).filter(
  (a) => !a.latest && stageRank(a.best.stage) >= QUARTER
)
// 2026年がラストイヤーだった組
export const finished = of(LAST).filter((a) => a.latest)
// 2028年がラストイヤーの組（2026年に出場し、準々決勝以上の経験がある組だけ）
export const after = of(NEXT + 1).filter(
  (a) => a.latest && stageRank(a.best.stage) >= QUARTER
)
// 2026年の準決勝以上に進んだ組の早見表。ラストイヤーが近い順
export const semifinalists = acts
  .filter((a) => a.latestStage >= SEMI)
  .toSorted(
    (a, b) => a.lastYear - b.lastYear || a.name.localeCompare(b.name, "ja")
  )

const listed = new Map(
  [...next, ...absent, ...finished, ...after, ...semifinalists].map((a) => [
    a.id,
    a,
  ])
)
export const actOf = (id: string) => listed.get(id) ?? null
