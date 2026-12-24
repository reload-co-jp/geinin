import { describe, expect, test } from "vitest"
import {
  newsCoverage,
  newsMonths,
  programYears,
  raceSeries,
  yearsOfProgram,
} from "@/lib/charts"

const M1 = "M-1グランプリ"
const r = (
  year: number,
  stage: string,
  rank: number | null = null,
  via: string | null = null
) => ({ year, competition: M1, stage, rank, via, raceId: null })

describe("raceSeries", () => {
  const held = () => [2009, 2010, 2015, 2016, 2017]

  test("開催の無い年はつなぎ、記録の無い開催をはさむと線を切る", () => {
    const [s] = raceSeries(
      [r(2010, "3回戦"), r(2015, "準決勝"), r(2017, "決勝", 1)],
      held
    )
    expect(s.runs.map((run) => run.map((p) => p.year))).toEqual([
      [2010, 2015],
      [2017],
    ])
    expect(s.runs[1][0].label).toBe("優勝")
  })

  test("同じ年に複数の名義で出ていれば、先まで進んだ方を採る", () => {
    const [s] = raceSeries(
      [
        r(2016, "2回戦", null, "A"),
        r(2016, "決勝", 3, "B"),
        r(2017, "1回戦", null, "A"),
      ],
      held
    )
    expect(s.runs[0][0]).toMatchObject({ label: "決勝 3位", via: "B" })
  })

  test("1年だけ・1回戦だけの大会は出さない", () => {
    expect(raceSeries([r(2016, "決勝", 1)], held)).toEqual([])
    expect(raceSeries([r(2016, "1回戦"), r(2017, "1回戦")], held)).toEqual([])
  })
})

describe("yearsOfProgram", () => {
  const years = (
    note: string | null,
    status: "current" | "past" | null = null
  ) => yearsOfProgram({ note, status }, 2026)

  test.each([
    ["1996年10月 - 1998年3月、フジテレビ", [1996, 1997, 1998]],
    ["2015年10月10日 - 12月26日、テレビ東京", [2015]],
    ["2011年・2013年、キッズステーション", [2011, 2013]],
    ["フジテレビ、2012年4月-2013年3月", [2012, 2013]],
    ["2009-2011年、TBS", [2009, 2010, 2011]],
    ["フジテレビ", []],
    [null, []],
  ])("%s", (note, expected) => expect(years(note)).toEqual(expected))

  test("出演中の番組は取得した年まで続いているとみなす", () => {
    expect(years("2024年12月27日 - 、東海テレビ", "current")).toEqual([
      2024, 2025, 2026,
    ])
    expect(years("青森朝日放送、2025年4月 -", "current")).toEqual([2025, 2026])
    // 終わりの年が分からなければ始まりの年だけ
    expect(years("2024年4月 -", "past")).toEqual([2024])
  })
})

test("programYears は間の0本の年も並べる", () => {
  const note = (n: string | null) => ({ note: n, status: null })
  expect(
    programYears([note("2023年"), note("2025年"), note("TBS")], 2026)
  ).toEqual({
    dated: 2,
    years: [
      { key: "2023", count: 1 },
      { key: "2024", count: 0 },
      { key: "2025", count: 1 },
      { key: "2026", count: 0 },
    ],
  })
  expect(programYears([], 2026)).toEqual({ dated: 0, years: [] })
})

test("newsCoverage は最も古い記事の翌月からを、12か月まで数える", () => {
  const entry = (...dates: string[]) => ({
    fetched_at: "2026-02-10T00:00:00.000Z",
    items: dates.map((d) => ({
      title: "",
      link: "",
      source: "",
      pubDate: new Date(d).toUTCString(),
    })),
  })
  expect(newsCoverage(entry("2026-01-20", "2025-11-05"))).toEqual([
    "2025-12",
    "2026-01",
    "2026-02",
  ])
  expect(newsCoverage(entry("2020-01-01"))).toHaveLength(12)
  expect(newsCoverage(entry())).toEqual([])
  expect(newsMonths(["2025-12", "2026-01"], [{ date: "2026-01-20" }])).toEqual([
    { key: "2025-12", count: 0 },
    { key: "2026-01", count: 1 },
  ])
})
