import { expect, test } from "vitest"
import { entrantsOf, passersOf, prelimYears, stagesOf } from "@/app/m1/shared"
import { db } from "@/lib/db"
import { M1, prelimHref, STAGE_SLUGS } from "@/lib/m1"

test("通過者は次の回戦の出場組で、この回戦の出場組に含まれる", () => {
  const pass = passersOf(2024, "3回戦")
  expect(pass?.next).toBe("準々決勝")
  const urls = new Set(entrantsOf(2024, "3回戦").map((e) => e.url))
  expect(pass!.urls.size).toBeGreaterThan(0)
  expect([...pass!.urls].every((u) => urls.has(u))).toBe(true)
})

test("次の回戦の記録がない回戦や準決勝は判定しない", () => {
  expect(passersOf(2024, "準決勝")).toBeNull()
  // 2020年は3回戦の記録がないので、2回戦の通過は判定できない
  if (!stagesOf(2020).includes("3回戦"))
    expect(passersOf(2020, "2回戦")).toBeNull()
})

test("成績からの回戦別ページへのリンクは、実在する M-1 のページだけを指す", () => {
  const pages = new Set(
    prelimYears.flatMap((y) =>
      stagesOf(y).map((s) => `/m1/${y}/${STAGE_SLUGS[s]}/`)
    )
  )
  const linked = db.competitionResults.flatMap((r) => {
    const href = prelimHref(r.competition_name, r.year, r.stage)
    return href ? [{ href, competition: r.competition_name }] : []
  })
  expect(linked.length).toBeGreaterThan(0)
  expect(linked.filter((l) => !pages.has(l.href))).toEqual([])
  expect(linked.filter((l) => l.competition !== M1)).toEqual([])
})

test("ほかの大会と、ページのない年は回戦別ページへリンクしない", () => {
  expect(prelimHref("R-1グランプリ", 2011, "準決勝")).toBeNull()
  expect(prelimHref("キングオブコント", 2020, "準決勝")).toBeNull()
  expect(prelimHref(M1, 2010, "準決勝")).toBeNull()
  expect(prelimHref(M1, 2015, "準決勝")).toBe("/m1/2015/sf/")
})
