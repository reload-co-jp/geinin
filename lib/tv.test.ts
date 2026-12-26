import { expect, test } from "vitest"
import { TV_PROGRAMS } from "@/data/tv-programs"
import dump from "@/data/tv.json"
import { parseEpisodes, schedule, subtitleOf } from "./tv"

const block = (title: string, sub: string, cast: string[]) =>
  `<div class=programdetail__item><a href=/program/1/2/></a><div class=item-wrap><div class=detail__ttl>${title} <div class=ttl__sub>${sub}</div></div><p class=item-text>説明<ul class=talentlist>${cast
    .map((c) => `<li class=talentlist__item><a href=/person/1/>${c}</a>`)
    .join("")}</ul></div></div>`

test("題名・放送日・局・出演者を取り出し、番組内容の文章は含めない", () => {
  expect(
    parseEpisodes(
      block("番組　夏SP", "2026年8月2日 テレビ朝日 ※10分短縮", [
        "甲&amp;乙",
        "丙",
        "丙",
      ]),
      "1"
    )
  ).toEqual([
    {
      program: "1",
      url: "https://thetv.jp/program/1/2/",
      title: "番組 夏SP",
      date: "2026-08-02",
      station: "テレビ朝日",
      cast: ["甲&乙", "丙"],
    },
  ])
})

test("放送日か出演者のない回は除く", () => {
  expect(parseEpisodes(block("番組", "", ["甲"]), "1")).toEqual([])
  expect(parseEpisodes(block("番組", "2026年8月2日 TBS", []), "1")).toEqual([])
})

test("題名の頭の番組名を省く", () => {
  expect(subtitleOf("番組「企画」", "番組")).toBe("「企画」")
  expect(subtitleOf("番組", "番組")).toBe("")
  expect(subtitleOf("年末SP 番組", "番組")).toBe("年末SP 番組")
})

test("今日・これから・最近に分け、14日より前は出さない", () => {
  const dates = [
    "2026-12-11",
    "2026-12-12",
    "2026-12-25",
    "2026-12-26",
    "2027-01-02",
    "2026-12-27",
  ]
  const s = schedule(
    dates.map((date) => ({ date })),
    "2026-12-26"
  )
  expect(s.today.map(([d]) => d)).toEqual(["2026-12-26"])
  expect(s.upcoming.map(([d]) => d)).toEqual(["2026-12-27", "2027-01-02"])
  expect(s.recent.map(([d]) => d)).toEqual(["2026-12-25", "2026-12-12"])
})

test("番組 id に重複がなく、放送回はすべて登録のある番組のもの", () => {
  const ids = new Set(TV_PROGRAMS.map((p) => p.id))
  expect(ids.size).toBe(TV_PROGRAMS.length)
  expect(dump.episodes.filter((e) => !ids.has(e.program))).toEqual([])
})
