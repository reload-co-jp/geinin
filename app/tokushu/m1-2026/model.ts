// M-1グランプリ2026 特集の優勝確率の試算と、歴代データの集計。
// 登録データ（決勝・準決勝の記録）と特集の手入力データ（M-1 以外の賞レース）だけから計算する
import type { CompetitionResult } from "@/lib/types"
import type { Award, AwardResult } from "./data"

export const YEAR = 2026
const M1 = "M-1グランプリ"

type R = Pick<
  CompetitionResult,
  "competition_name" | "year" | "entrant_id" | "stage" | "rank"
>

const m1 = (rs: R[]) => rs.filter((r) => r.competition_name === M1)
const finals = (rs: R[]) => m1(rs).filter((r) => r.stage === "決勝")

// ---- 年表 ----

const STAGES = ["1回戦", "2回戦", "3回戦", "準々決勝", "準決勝", "決勝"]

export type Cell = { year: number; stage: string | null; rank: number | null }

// 年ごとに到達したいちばん先の回戦
export const timeline = (rs: R[], id: string, years: number[]): Cell[] =>
  years.map((year) => {
    const best = m1(rs)
      .filter((r) => r.entrant_id === id && r.year === year)
      .toSorted((a, b) => STAGES.indexOf(b.stage) - STAGES.indexOf(a.stage))[0]
    return { year, stage: best?.stage ?? null, rank: best?.rank ?? null }
  })

// ---- 試算の要素 ----

// 過去の決勝の順位を、新しい年ほど重くして足す（1位=1.0 … 10位=0.1、1年さかのぼるごとに0.8倍）
export const finalsScore = (rs: R[], id: string, year = YEAR) =>
  finals(rs)
    .filter((r) => r.entrant_id === id && r.year < year && r.rank)
    .reduce((s, r) => s + ((11 - r.rank!) / 10) * 0.8 ** (year - 1 - r.year), 0)

// 直近5大会で準決勝以上に進んだ回数
export const semiCount = (rs: R[], id: string, year = YEAR) =>
  new Set(
    m1(rs)
      .filter(
        (r) =>
          r.entrant_id === id &&
          r.year < year &&
          r.year >= year - 5 &&
          (r.stage === "準決勝" || r.stage === "決勝")
      )
      .map((r) => r.year)
  ).size

const POINTS: Record<AwardResult, number> = {
  優勝: 3,
  準優勝: 2,
  決勝: 1,
  本選: 1,
}

// M-1 以外の賞レースの点。前のコンビ・ユニットでの記録は半分に数える
export const awardScore = (awards: Award[], onlyYear?: number) =>
  awards
    .filter((a) => onlyYear === undefined || a.year === onlyYear)
    .reduce((s, a) => s + POINTS[a.result] * (a.prev ? 0.5 : 1), 0)

export const WEIGHTS = {
  finals: 0.4,
  semis: 0.2,
  awards: 0.2,
  momentum: 0.2,
} as const

export const FACTOR_LABELS: Record<keyof typeof WEIGHTS, string> = {
  finals: "M-1決勝の実績",
  semis: "M-1予選の安定度",
  awards: "他の賞レースの実績",
  momentum: "今年の勢い",
}

// 敗者復活の枠に割り当てる確率。2002〜2025年の20大会で、敗者復活から優勝したのは
// 2007年のサンドウィッチマンの1組だけ（敗者復活戦は2002年から）
export const REVIVAL_SHARE = 1 / 20

// 指数の傾き。歴代の決勝では、実績のある組とない組の優勝率に大きな差がない（historyStats）ので、
// 1位と最下位の差が数倍に収まるよう控えめにする
const BETA = 2

export type Entry = { nodeId: string; awards: Award[] }

export type Estimate = {
  nodeId: string
  raw: Record<keyof typeof WEIGHTS, number>
  // 各要素を9組の最大値で割った 0〜1
  norm: Record<keyof typeof WEIGHTS, number>
  score: number
  prob: number
}

export const estimate = (rs: R[], entries: Entry[], year = YEAR) => {
  const raw = entries.map((e) => ({
    nodeId: e.nodeId,
    raw: {
      finals: finalsScore(rs, e.nodeId, year),
      semis: semiCount(rs, e.nodeId, year),
      awards: awardScore(e.awards),
      momentum: awardScore(e.awards, year),
    },
  }))
  const keys = Object.keys(WEIGHTS) as (keyof typeof WEIGHTS)[]
  const max = Object.fromEntries(
    keys.map((k) => [k, Math.max(...raw.map((r) => r.raw[k]))])
  ) as Record<keyof typeof WEIGHTS, number>
  const scored = raw.map((r) => {
    const norm = Object.fromEntries(
      keys.map((k) => [k, max[k] ? r.raw[k] / max[k] : 0])
    ) as Record<keyof typeof WEIGHTS, number>
    const score = keys.reduce((s, k) => s + WEIGHTS[k] * norm[k], 0)
    return { ...r, norm, score }
  })
  const total = scored.reduce((s, r) => s + Math.exp(BETA * r.score), 0)
  return scored
    .map((r): Estimate => ({
      ...r,
      prob: ((1 - REVIVAL_SHARE) * Math.exp(BETA * r.score)) / total,
    }))
    .toSorted((a, b) => b.prob - a.prob)
}

// ---- 歴代の傾向 ----

export type Champion = {
  year: number
  nodeId: string
  priorFinals: number
  // 結成からの年数（優勝した年 − 結成年）。結成年が未登録なら null
  yearsSinceFormed: number | null
}

export const champions = (
  rs: R[],
  formedYear: (nodeId: string) => number | null
): Champion[] =>
  finals(rs)
    .filter((r) => r.rank === 1)
    .toSorted((a, b) => a.year - b.year)
    .map((w) => {
      const fy = formedYear(w.entrant_id)
      return {
        year: w.year,
        nodeId: w.entrant_id,
        priorFinals: finals(rs).filter(
          (r) => r.entrant_id === w.entrant_id && r.year < w.year
        ).length,
        yearsSinceFormed: fy ? w.year - fy : null,
      }
    })

type Rate = { label: string; wins: number; total: number }

// 決勝進出者を「その年までの決勝経験」で分けた優勝率（from 年以降、優勝者の決まった大会）
export const historyStats = (rs: R[], from = 2015) => {
  const fs = finals(rs)
  const decided = new Set(fs.filter((r) => r.rank === 1).map((r) => r.year))
  const rows = fs.filter((r) => r.year >= from && decided.has(r.year))
  const groups: Record<string, Rate> = {
    first: { label: "初めての決勝", wins: 0, total: 0 },
    again: { label: "2回目以降の決勝", wins: 0, total: 0 },
    top3: { label: "過去に3位以内", wins: 0, total: 0 },
  }
  for (const r of rows) {
    const prior = fs.filter(
      (p) => p.entrant_id === r.entrant_id && p.year < r.year
    )
    const keys = prior.length === 0 ? ["first"] : ["again"]
    if (prior.some((p) => p.rank && p.rank <= 3)) keys.push("top3")
    for (const k of keys) {
      groups[k].total++
      if (r.rank === 1) groups[k].wins++
    }
  }
  return { years: [...decided].filter((y) => y >= from).length, groups }
}
