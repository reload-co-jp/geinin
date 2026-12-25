import { expect, test } from "vitest"
import {
  decades,
  details,
  generations,
  likeMinded,
  relatedTopics,
  strongPairs,
  topicNews,
  topicStats,
  versatile,
} from "./insights"
import { appearancesOf } from "./reasons"
import { topicBySlug, topics, topicsOf } from "./model"

test("一緒に挙げられやすい種類は、自分を含まず全体より割合が高い", () => {
  for (const t of topics)
    for (const p of relatedTopics(t)) {
      expect(p.topic).not.toBe(t)
      expect(p.lift).toBeGreaterThan(1)
      expect(p.count).toBe(
        t.members.filter((m) => topicsOf(m.id).includes(p.topic)).length
      )
    }
})

test("組み合わせは向きを入れ替えて重複しない", () => {
  const keys = strongPairs(Infinity).map((p) =>
    [p.from.slug, p.topic.slug].toSorted().join()
  )
  expect(keys.length).toBeGreaterThan(0)
  expect(new Set(keys).size).toBe(keys.length)
})

test("趣味が合う組は1組1回で、並べたメンバー全員に共通する", () => {
  const groups = likeMinded(Infinity)
  expect(new Set(groups.map((g) => g.id)).size).toBe(groups.length)
  for (const g of groups)
    for (const t of g.topics)
      for (const m of g.members) expect(topicsOf(m.id)).toContain(t)
})

test("種類の多い順に、同じ人を重ねずに並べる", () => {
  const xs = versatile()
  expect(new Set(xs.map((m) => m.id)).size).toBe(xs.length)
  expect(xs[0].topics.length).toBeGreaterThanOrEqual(xs.at(-1)!.topics.length)
})

test("年代は古い順で、人数は一覧を超えない", () => {
  for (const t of topics) {
    const ds = decades(t.members)
    expect(ds.map(([d]) => d)).toEqual(ds.map(([d]) => d).toSorted())
    expect(ds.reduce((n, [, c]) => n + c, 0)).toBeLessThanOrEqual(
      t.members.length
    )
  }
  for (const g of generations)
    for (const x of g.top) expect(x.percent).toBeLessThanOrEqual(100)
})

test("こだわりは同じ表記を重ねず、成績は一覧の芸人だけ", () => {
  for (const t of topics) {
    const words = details(t).map((d) => d.word)
    expect(new Set(words).size).toBe(words.length)
    const ids = new Set(t.members.map((m) => m.id))
    for (const r of topicStats(t).records) expect(ids.has(r.id)).toBe(true)
  }
})

test("ニュースは芸名に含まれる語や、病気・改名などの記事を拾わない", () => {
  const titles = topics.flatMap((t) => topicNews(t).map((a) => a.title))
  expect(titles.length).toBeGreaterThan(0)
  expect(titles.join()).not.toMatch(/改名|がん|治療/)
  const yakyu = topicBySlug.get("yakyu")!
  const ids = new Set([
    ...yakyu.members.map((m) => m.id),
    ...appearancesOf(yakyu).flatMap((a) => a.people),
  ])
  for (const a of topicNews(yakyu))
    expect(a.nodes.every((id) => ids.has(id))).toBe(true)
})
