import { expect, test } from "vitest"
import { rankingBySlug, rankings } from "@/app/ranking/shared"
import { db } from "@/lib/db"

test("同じ値は同順位にし、次の順位は繰り下げる", () => {
  for (const r of rankings) {
    r.rows.forEach((x, i) => {
      if (i === 0) expect(x.rank).toBe(1)
      else {
        const prev = r.rows[i - 1]
        expect(x.value).toBeLessThanOrEqual(prev.value)
        expect(x.rank).toBe(x.value === prev.value ? prev.rank : i + 1)
      }
    })
  }
})

test("決勝進出回数は登録済みの決勝結果と一致する", () => {
  const finals = rankingBySlug.get("finals")!
  const total = finals.rows.reduce((n, r) => n + r.value, 0)
  const registered = db.competitionResults.filter((r) => r.stage === "決勝")
  expect(total).toBeLessThanOrEqual(registered.length)
  const top = finals.rows[0]
  expect(registered.filter((r) => r.entrant_id === top.id).length).toBe(
    top.value
  )
})

test("優勝回数ランキングは優勝した出場者だけ", () => {
  const wins = rankingBySlug.get("wins")!
  expect(wins.rows.every((r) => r.value >= 1)).toBe(true)
  const m1Winners = new Set(
    db.competitionResults
      .filter(
        (r) =>
          r.competition_name === "M-1グランプリ" &&
          r.stage === "決勝" &&
          r.rank === 1
      )
      .map((r) => r.entrant_id)
  )
  for (const id of m1Winners)
    expect(wins.rows.some((r) => r.id === id)).toBe(true)
})

test("準決勝のランキングは同じ大会・年を重ねて数えない", () => {
  const years = { m1: 22, kok: 19, r1: 24 }
  for (const [slug, max] of Object.entries(years)) {
    const r = rankingBySlug.get(`semifinals-${slug}`)!
    expect(r.rows[0].value).toBeLessThanOrEqual(max)
    for (const x of r.rows)
      expect(new Set(x.detail.match(/\d{4}/g)).size).toBe(x.value)
  }
})

test("準決勝の合計は大会別の合計と一致する", () => {
  const sum = (slug: string) =>
    rankingBySlug.get(slug)!.rows.reduce((n, r) => n + r.value, 0)
  expect(sum("semifinals")).toBe(
    sum("semifinals-m1") + sum("semifinals-kok") + sum("semifinals-r1")
  )
})

test("準決勝の回数が報道の通算回数と一致する", () => {
  // お笑いナタリー「キングオブコント2025」準決勝進出者の記事にある通算回数
  const kok = rankingBySlug.get("semifinals-kok")!
  const until2025 = (name: string) =>
    kok.rows
      .find((r) => r.name === name)!
      .detail.match(/\d{4}/g)!
      .filter((y) => Number(y) <= 2025).length
  expect(until2025("しずる")).toBe(13)
  expect(until2025("ななまがり")).toBe(11)
  expect(until2025("モンスターエンジン")).toBe(11)
  expect(until2025("うるとらブギーズ")).toBe(9)
  expect(until2025("ロングコートダディ")).toBe(7)
})

test("決勝未進出のランキングに決勝進出者を含めない", () => {
  const names = new Set(["M-1グランプリ", "キングオブコント", "R-1グランプリ"])
  const finalists = new Set(
    db.competitionResults
      .filter((r) => r.stage === "決勝" && names.has(r.competition_name))
      .map((r) => r.entrant_id)
  )
  const rows = rankingBySlug.get("semifinals-no-final")!.rows
  expect(rows.some((r) => finalists.has(r.id))).toBe(false)
})
