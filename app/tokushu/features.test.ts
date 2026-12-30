import { expect, test } from "vitest"
import semifinals from "@/data/semifinals.json"
import { db } from "@/lib/db"
import { resolve } from "./feature"
import { features } from "./features"
import { shops } from "./business/shops"
import { feature as kaimei } from "./kaimei/data"
import { feature as raceUnits } from "./race-units/data"
import { units } from "./units/list"

const entries = features.flatMap((f) => f.sections.flatMap((s) => s.entries))

test("登録済みの芸人・組だけに id でリンクし、すべての項目に出典がある", () => {
  for (const e of entries) {
    for (const w of e.who) expect(resolve(w).name, e.name).toBeTruthy()
    expect(e.sources.length, e.name).toBeGreaterThan(0)
    for (const [, url] of e.sources) expect(url).toMatch(/^https:\/\//)
  }
})

test("URL・節の id・項目名は記事の中で重複しない", () => {
  expect(new Set(features.map((f) => f.href)).size).toBe(features.length)
  for (const f of features) {
    const names = f.sections.flatMap((s) => s.entries.map((e) => e.name))
    expect(new Set(names).size).toBe(names.length)
    expect(new Set(f.sections.map((s) => s.id)).size).toBe(f.sections.length)
  }
})

test("賞レースのユニットの成績は登録データと一致する", () => {
  const units = raceUnits.sections
    .filter((s) => s.id !== "challengers")
    .flatMap((s) => s.entries)
  for (const e of units) {
    const names = e.name.split("／")
    const ids = e.who.filter((w) => w.startsWith("g:"))
    for (const part of e.meta.split(" / ")) {
      const [, race, years, result] = part.match(
        /^(\D+?|M-1グランプリ)([\d・]+) (.+)$/
      )!
      for (const year of years.split("・").map(Number)) {
        const ok =
          db.competitionResults.some(
            (r) =>
              ids.includes(r.entrant_id) &&
              r.competition_name === race &&
              r.year === year &&
              (r.stage === result || `${r.rank}位` === result)
          ) ||
          (result === "準決勝" &&
            semifinals.events.some(
              (s) =>
                s.competition === race &&
                s.year === year &&
                s.names.some((n) => names.includes(n))
            ))
        // マンプクトリオの M-1 は組の id を持たせていないので名前で確かめる
        const byName = db.groups.some(
          (g) =>
            names.includes(g.name) &&
            db.competitionResults.some(
              (r) =>
                r.entrant_id === `g:${g.id}` &&
                r.competition_name === race &&
                r.year === year &&
                r.stage === result
            )
        )
        expect(ok || byName, `${e.name} ${part}`).toBe(true)
      }
    }
  }
})

test("ユニットの個別ページは URL が重複せず、メンバー・経緯・年表・作品・出典がそろう", () => {
  expect(new Set(units.map((u) => u.slug)).size).toBe(units.length)
  for (const u of units) {
    expect(u.slug).toMatch(/^[a-z0-9-]+$/)
    for (const [m] of u.members) expect(resolve(m).name, u.name).toBeTruthy()
    for (const xs of [u.members, u.story, u.timeline, u.works, u.sources])
      expect(xs.length, u.name).toBeGreaterThan(0)
    // 表示の key に使う
    for (const xs of [u.members, u.works])
      expect(new Set(xs.map(([x]) => x)).size, u.name).toBe(xs.length)
    // 年表は古い順
    const years = u.timeline.map(([when]) => Number(when.slice(0, 4)))
    expect(years, u.name).toEqual([...years].sort((a, b) => a - b))
  }
})

test("飲食店の個別ページは URL が重複せず、基本情報・経緯・年表・出典がそろう", () => {
  expect(new Set(shops.map((s) => s.slug)).size).toBe(shops.length)
  for (const s of shops) {
    expect(s.slug).toMatch(/^[a-z0-9-]+$/)
    for (const xs of [s.who, s.info, s.story, s.timeline, s.sources])
      expect(xs.length, s.name).toBeGreaterThan(0)
    // 表示の key に使う
    expect(new Set(s.info.map(([x]) => x)).size, s.name).toBe(s.info.length)
    // 年表は古い順
    const years = s.timeline.map(([when]) => Number(when.slice(0, 4)))
    expect(years, s.name).toEqual([...years].sort((a, b) => a - b))
  }
})

test("改名の記事に書いた賞レースの成績は、登録データと一致し、改名より後のもの", () => {
  const { entries } = kaimei.sections.find((s) => s.id === "winners")!
  for (const e of entries) {
    const [when, record] = e.meta.split(" / ")
    const [, race, years, result] = record.match(
      /^(\D+|M-1グランプリ)([\d・]+) (.+)$/
    )!
    for (const year of years.split("・").map(Number)) {
      expect(year, e.name).toBeGreaterThan(Number(when.slice(0, 4)))
      const rank = db.competitionResults.find(
        (r) =>
          r.entrant_id === e.who[0] &&
          r.competition_name === race &&
          r.year === year &&
          r.stage === "決勝"
      )?.rank
      expect(rank === 1 ? "優勝" : `${rank}位`, e.name).toBe(result)
    }
  }
})
