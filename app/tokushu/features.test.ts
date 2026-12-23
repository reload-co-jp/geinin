import { expect, test } from "vitest"
import semifinals from "@/data/semifinals.json"
import { db } from "@/lib/db"
import { resolve } from "./feature"
import { features } from "./features"
import { feature as raceUnits } from "./race-units/data"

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
