import { expect, test } from "vitest"
import entrants from "@/data/semifinal-entrants.json"
import dump from "@/data/semifinals.json"
import { db, graph } from "@/lib/db"
import {
  parseSemifinalists,
  SAME_ENTRANT,
  SEMIFINAL_ALIASES,
  semifinalResolver,
} from "@/lib/semifinals"

const h = (id: number, title: string) =>
  `<a id="finalist${id}"></a> <h2>${title}</h2>`

test("準決勝進出者の見出しの下の名前だけを読む", () => {
  const html = `${h(1, "決勝進出者")}<a href="/1">A</a>${h(2, "準決勝進出者")}
    <a href="/1">アルコ&amp;ピース</a>
     / 
    <a href="/2">トム・ブラウン</a>
     / 
    D・N・A
    ${h(3, "準々決勝進出者")}<a href="/3">C</a>`
  expect(parseSemifinalists(html)).toEqual([
    "アルコ&ピース",
    "トム・ブラウン",
    "D・N・A",
  ])
  expect(parseSemifinalists("<p>なし</p>")).toEqual([])
})

test("敗者復活戦の出場者は準決勝に含めない", () => {
  const html = `${h(2, "準決勝進出者")}<h3>準決勝</h3>A / B<h3>敗者復活戦</h3>B`
  expect(parseSemifinalists(html)).toEqual(["A", "B"])
})

test("名前の対応表は登録済みのノードを指す", () => {
  for (const id of [
    ...Object.values(SEMIFINAL_ALIASES),
    ...Object.entries(SAME_ENTRANT).flat(),
  ])
    expect(graph.nodes.has(id), id).toBe(true)
})

test("コンビ名を前に付けたピンの名義をその芸人に対応させる", () => {
  const find = semifinalResolver(db)
  const label = (name: string) =>
    graph.nodes.get(find(name, "R-1グランプリ", 2018) ?? "")?.label
  expect(label("霜降り明星・粗品")).toBe("粗品")
  expect(label("ピース又吉")).toBe("又吉直樹")
})

test("大会より後に結成された同名の組には対応させない", () => {
  // KOC 2008 の「フラミンゴ」と、2026年結成の登録済みの「フラミンゴ」は別の組
  const find = semifinalResolver(db)
  expect(find("フラミンゴ", "キングオブコント", 2008)).toBe("g:furamingo")
  // 結成した年の大会には対応させ、その前の年の大会には対応させない
  const { formation_date, name } = db.groups.find(
    (g) => g.id === "yoshimoto-m1-33040"
  )!
  const formed = Number(formation_date!.slice(0, 4))
  expect(find(name, "キングオブコント", formed)).toBe("g:yoshimoto-m1-33040")
  expect(find(name, "キングオブコント", formed - 1)).toBeNull()
})

test("名簿に空や重複がない", () => {
  for (const e of dump.events) {
    expect(e.names.length, `${e.competition}${e.year}`).toBeGreaterThan(20)
    expect(new Set(e.names).size).toBe(e.names.length)
    expect(e.names.every((n) => n && !/[<>]/.test(n))).toBe(true)
  }
})

test("登録した準決勝進出者の id と所属が、既存の登録とぶつからない", () => {
  const ids = (xs: { id: string }[]) => xs.map((x) => x.id)
  expect(new Set(ids(db.people)).size).toBe(db.people.length)
  expect(new Set(ids(db.groups)).size).toBe(db.groups.length)
  const people = new Set(ids(db.people))
  const groups = new Set(ids(db.groups))
  for (const [p, g] of entrants.members) {
    expect(people, p).toContain(p)
    expect(groups, g).toContain(g)
  }
})

test("登録した組には準決勝の記録がある", () => {
  const seen = new Set(db.competitionResults.map((r) => r.entrant_id))
  for (const g of entrants.groups) expect(seen, g.name).toContain(`g:${g.id}`)
})
