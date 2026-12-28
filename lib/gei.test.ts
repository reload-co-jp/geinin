import { expect, test } from "vitest"
import { excludedGei, manualGei } from "@/data/gei"
import geiWiki from "@/data/gei-wiki.json"
import { geiPages } from "@/app/gei/model"
import { db, geiOf, graph, ownGeiOf } from "@/lib/db"
import { extractGei } from "@/lib/gei"
import { geiTagsIn } from "@/lib/gei-tags"

test("語から芸の種類を拾い、まぎらわしい語は拾わない", () => {
  expect(geiTagsIn("一人コント")).toEqual(["conte", "pin"])
  expect(geiTagsIn("ギター漫談")).toEqual(["mandan", "utaneta"])
  expect(geiTagsIn("物真似")).toEqual(["monomane"])
  expect(geiTagsIn("ラジコンのコントロール")).toEqual([])
  expect(geiTagsIn("ギャグ漫画作成")).toEqual([])
})

test("Wikipedia の芸風・ネタ作成者・冒頭の肩書きを取り出す", () => {
  const box = (fields: string, lead: string) =>
    `{{Infobox お笑い芸人\n${fields}\n}}\n'''名前'''（なまえ、[[1980年]] - ）は、${lead}`
  expect(
    extractGei(
      box(
        "| 芸風 = [[漫談]]、[[物真似|ものまね]]<br />[[コント]]<ref>x</ref>",
        "日本の[[お笑い芸人]]。"
      )
    )
  ).toEqual({ style: ["漫談", "ものまね", "コント"] })
  expect(
    extractGei(
      box("| ネタ作成者 = 両者<br />（漫才：剛、コント：礼二）", "漫才コンビ。")
    )
  ).toEqual({ roles: ["漫才コンビ"], writes: ["漫才", "コント"] })
  // 括弧の中の読点では分けない
  expect(
    extractGei(box("| 芸風 = ピン芸（フリップネタ、歌ネタ）、漫談", "芸人。"))
  ).toEqual({ style: ["ピン芸（フリップネタ、歌ネタ）", "漫談"] })
  // 家族や師匠の肩書きは本人の芸ではない
  expect(extractGei(box("", "漫才師の父を持つお笑い芸人。"))).toEqual({})
})

test("登録済みのIDだけに付き、根拠が必ずある", () => {
  for (const id of [
    ...Object.keys(manualGei),
    ...Object.keys(excludedGei),
    ...Object.keys(geiWiki.nodes),
  ])
    expect(graph.nodes.has(id), id).toBe(true)
  for (const p of db.people)
    for (const g of geiOf(`p:${p.id}`))
      expect(g.evidence.length, `${p.id} ${g.slug}`).toBeGreaterThan(0)
})

test("1組に複数の種類が付き、メンバーは組の種類を引き継ぐ", () => {
  const slugs = (id: string) => geiOf(id).map((g) => g.slug)
  expect(slugs("g:nakagawake")).toEqual(
    expect.arrayContaining(["manzai", "conte"])
  )
  const m = db.memberships.find(
    (x) => x.group_id === "nakagawake" && x.status === "current"
  )!
  expect(slugs(`p:${m.person_id}`)).toEqual(
    expect.arrayContaining(["manzai", "conte"])
  )
  // 組の分には組の名前を添え、本人に直接付いた種類とは分ける
  const texts = (gei: ReturnType<typeof geiOf>) =>
    gei.flatMap((g) => g.evidence.map((e) => e.text)).join()
  expect(texts(geiOf(`p:${m.person_id}`))).toContain("中川家：")
  expect(texts(ownGeiOf(`p:${m.person_id}`))).not.toContain("中川家：")
})

test("種類別の一覧は重複せず、主な種類がそろう", () => {
  expect(geiPages.map((t) => t.slug)).toEqual(
    expect.arrayContaining(["manzai", "conte", "pin", "monomane", "utaneta"])
  )
  for (const t of geiPages)
    expect(new Set(t.members.map((m) => m.id)).size).toBe(t.members.length)
})
