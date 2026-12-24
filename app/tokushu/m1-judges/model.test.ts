import { expect, test } from "vitest"
import { graph } from "@/lib/db"
import { judgeIds, judgesByYear } from "./data"
import { counts, editions, former, spans } from "./model"

test("開催のあった年がすべてそろい、人数が回ごとの定員と合う", () => {
  const size = (y: number) => (y === 2016 ? 5 : y === 2015 || y >= 2024 ? 9 : 7)
  expect(judgesByYear.map(([y]) => y)).toEqual([
    ...Array.from({ length: 10 }, (_, i) => 2001 + i),
    ...Array.from({ length: 12 }, (_, i) => 2015 + i),
  ])
  for (const [y, names] of judgesByYear) {
    expect(names, String(y)).toHaveLength(size(y))
    expect(new Set(names).size).toBe(names.length)
  }
})

test("審査員の id は登録済みで、一覧に出てくる", () => {
  const all = new Set(judgesByYear.flatMap(([, n]) => n))
  for (const [name, id] of Object.entries(judgeIds)) {
    expect(graph.nodes.has(id), name).toBe(true)
    expect(all.has(name), name).toBe(true)
  }
})

test("担当回数は年ごとの一覧から数える", () => {
  const count = (n: string) => counts.find((c) => c.name === n)?.value
  // 松本人志は2004・2015・2024〜2026年を除く全回
  expect(count("松本人志")).toBe(22 - 5)
  expect(count("駒場孝")).toBe(2)
  expect(editions[0].year).toBe(2026)
})

test("続く年はまとめ、開催のない年では途切れない", () => {
  expect(spans([2009, 2010, 2015, 2017])).toBe("2009〜2015年、2017年")
})

test("優勝経験のある審査員", () => {
  const won = former.filter((f) => f.won).map((f) => f.name)
  for (const n of ["礼二", "哲夫", "駒場孝", "富澤たけし", "石田明"])
    expect(won).toContain(n)
  expect(won).not.toContain("塙宣之")
})
