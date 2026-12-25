import { expect, test } from "vitest"
import { catalog } from "./catalog"
import { pickMore } from "./pick-more"

test("どの特集も自分を除く記事へつながり、同じ分類を先に出す", () => {
  const linked = new Set<string>()
  for (const c of catalog) {
    const picked = pickMore(catalog, c.href)
    expect(picked.length).toBeGreaterThanOrEqual(4)
    expect(picked).not.toContain(c)
    expect(new Set(picked).size).toBe(picked.length)
    expect(picked[0].category).toBe(c.category)
    for (const p of picked) linked.add(p.href)
  }
  // どの特集にも、ほかの特集からのリンクがある
  expect(linked.size).toBe(catalog.length)
})

test("下層は親の記事として扱い、一覧ページには出さない", () => {
  expect(pickMore(catalog, "/tokushu/units/lafu/")).toEqual(
    pickMore(catalog, "/tokushu/units/")
  )
  expect(pickMore(catalog, "/tokushu/")).toEqual([])
})
