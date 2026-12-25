import { expect, test } from "vitest"
import { CATEGORIES, topicBySlug, topics, topicsOf, wordsOf } from "./model"

test("並べて書かれた項目を分け、括弧の中は分けない", () => {
  expect(wordsOf("野球 カラオケ 麻雀").map((w) => w.text)).toEqual([
    "野球",
    "カラオケ",
    "麻雀",
  ])
  expect(wordsOf("サッカー(部活・社会人)").map((w) => w.text)).toEqual([
    "サッカー(部活・社会人)",
  ])
  expect(wordsOf("野球）")[0].text).toBe("野球")
  expect(wordsOf("補足)麻雀(Mリーグ)")[0].text).toBe("麻雀(Mリーグ)")
})

test("観戦はするスポーツと分ける", () => {
  expect(wordsOf("野球")[0].watch).toBe(false)
  expect(wordsOf("野球観戦")[0].watch).toBe(true)
  expect(wordsOf("プロレス・格闘技観戦").every((w) => w.watch)).toBe(true)
})

test("どの種類にも十分な人数がいて、1人は1つの節にだけ載る", () => {
  expect(new Set(topics.map((t) => t.slug)).size).toBe(topics.length)
  for (const t of topics) {
    expect(CATEGORIES).toContain(t.category)
    expect(t.members.length, t.label).toBeGreaterThanOrEqual(5)
    expect(new Set(t.members.map((m) => m.id)).size).toBe(t.members.length)
  }
})

test("語は含むが中身の違うものを拾わない", () => {
  const words = (slug: string) =>
    topicBySlug.get(slug)!.members.flatMap((m) => m.words)
  expect(words("marathon").join()).not.toContain("プランニング")
  expect(words("soccer").join()).not.toContain("サッカーゲーム")
  expect(words("uta").join()).not.toMatch(/短歌|歌舞伎/)
  expect(words("yakyu").join()).not.toContain("ものまね")
  expect(words("gourmet").join()).not.toContain("エスカレーター")
  expect(words("pet").join()).not.toMatch(/ペットボトル|トランペット/)
  expect(words("kuruma").join()).not.toMatch(/一輪車|自転車|電車/)
  expect(words("biyo").join()).not.toContain("美容院")
})

test("芸人から同じ趣味の一覧へたどれる", () => {
  const t = topicBySlug.get("ryori")!
  expect(topicsOf(t.members[0].id)).toContain(t)
  expect(topicsOf("p:nobody")).toEqual([])
})
