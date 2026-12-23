import { expect, test } from "vitest"
import { kohaku } from "./data"
import {
  blocksOf,
  KINDS,
  kindsOf,
  nameOf,
  numberOnes,
  wikiUrl,
  worksOf,
} from "./model"
import { db } from "@/lib/db"

const known = new Set(
  [...db.people, ...db.groups].flatMap((n) => [n.name, ...n.aliases])
)

test.each(KINDS)("%s の作品は重複せず、登録のある芸人は id で書く", (kind) => {
  const works = worksOf(kind)
  expect(new Set(works.map((w) => w.title)).size).toBe(works.length)
  for (const w of works) {
    expect(w.date, w.title).toMatch(/^\d{4}(-\d{2}){0,2}$/)
    for (const by of w.by) {
      const n = nameOf(by)
      if (!n.id) expect(known.has(n.name), n.name).toBe(false)
    }
  }
})

test("最近の作品は新しい順、それ以外の節は古い順に並べる", () => {
  for (const kind of KINDS)
    for (const b of blocksOf[kind]) {
      const dates = b.works.map((w) => w.date)
      const sorted = dates.toSorted()
      expect(dates, `${kind} ${b.id}`).toEqual(
        b.id === "new" ? sorted.reverse() : sorted
      )
    }
})

test("紅白の出場は年順で、回数と年が対応する", () => {
  for (const k of kohaku) {
    expect(k.year - k.count, k.name).toBe(1949)
    k.by.forEach(nameOf)
  }
  expect(kohaku.map((k) => k.year)).toEqual(
    kohaku.map((k) => k.year).toSorted()
  )
})

test("オリコン1位の曲を数える", () => {
  expect(numberOnes.map((w) => w.title)).toEqual([
    "ガラガラヘビがやってくる",
    "WOW WAR TONIGHT 〜時には起こせよムーヴメント〜",
    "POWER",
    "全てが僕の力になる!",
    "Mickey",
  ])
})

test("組で載せた作品は、いまのメンバーのページからもたどれる", () => {
  expect(kindsOf("g:tetsutomo")).toEqual(["songs"])
  expect(kindsOf("p:y6221")).toEqual(["movies"])
  expect(kindsOf("p:y181")).toContain("movies")
  expect(kindsOf("p:nobody")).toEqual([])
})

test("記事名の空白は Wikipedia の URL に合わせる", () => {
  expect(wikiUrl("Mickey (曲)")).toBe(
    "https://ja.wikipedia.org/wiki/Mickey_(%E6%9B%B2)"
  )
})
