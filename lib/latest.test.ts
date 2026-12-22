import { describe, expect, it } from "vitest"
import {
  ageOn,
  birthdaysOn,
  buzzing,
  headline,
  mergeNews,
  shortDate,
  strictNews,
  surelyAbout,
  upcomingLives,
} from "@/lib/latest"
import type { Live } from "@/lib/lives"

const art = (title: string, pubDate: string, source = "ナタリー") => ({
  title: `${title} - ${source}`,
  link: `https://example.com/${encodeURIComponent(title)}`,
  pubDate,
  source,
})

describe("headline", () => {
  it("末尾の提供元を落とす", () => {
    expect(headline("見出し - ナタリー", "ナタリー")).toBe("見出し")
    expect(headline("見出し", "ナタリー")).toBe("見出し")
  })
})

describe("strictNews", () => {
  it("名前に加えて関係者名かお笑いの語が見出しにある記事だけを残す", () => {
    const items = [
      art("自信を持って発言しましょう。", "Wed, 11 Nov 2026 07:00:00 GMT"),
      art("しましょうがM-1準決勝へ", "Wed, 11 Nov 2026 07:00:00 GMT"),
      art("しましょうと相棒Xがライブ", "Wed, 11 Nov 2026 07:00:00 GMT"),
      art("しましょうがライブ", "Wed, 11 Nov 2026 07:00:00 GMT"),
    ]
    expect(
      strictNews(items, "しましょう", ["相棒X"]).map((a) => a.title)
    ).toEqual([
      "しましょうがM-1準決勝へ - ナタリー",
      "しましょうと相棒Xがライブ - ナタリー",
    ])
  })
})

describe("surelyAbout", () => {
  const solo = { partners: [], inGroup: false, known: true }
  const member = { inGroup: true, known: true }
  it("別の語の一部や、お笑いと分からない記事の短い名前は認めない", () => {
    expect(surelyAbout("堂安律とコンビ、吉本", { name: "律", ...solo })).toBe(
      false
    )
    expect(surelyAbout("柿ピーを超えるコンビ", { name: "柿", ...solo })).toBe(
      false
    )
    expect(
      surelyAbout("大学サッカーの漫才", {
        name: "サッカー",
        ...solo,
        known: false,
      })
    ).toBe(false)
  })
  it("知られた名義が単独の語として出ていれば認める", () => {
    expect(surelyAbout("錦鯉がM-1を語る", { name: "錦鯉", ...solo })).toBe(true)
  })
  it("コンビの一員の短い名前は、コンビ名か相方の名前があるときだけ認める", () => {
    const who = { name: "粗品", partners: ["霜降り明星", "せいや"], ...member }
    expect(surelyAbout("霜降り明星粗品が登場", who)).toBe(true)
    expect(surelyAbout("粗品をプレゼント、お笑いライブ", who)).toBe(false)
  })
  it("5文字以上の名前は見出しにあれば認める", () => {
    expect(
      surelyAbout("ミルクボーイ駒場が語る", {
        name: "ミルクボーイ",
        ...solo,
        known: false,
      })
    ).toBe(true)
  })
})

describe("mergeNews", () => {
  it("同じ記事を1件にまとめ、関係ノードを集めて新しい順に並べる", () => {
    const merged = mergeNews(
      [
        [
          "p:a",
          {
            fetched_at: "2026-11-11",
            items: [
              art("AとBが共演", "Tue, 10 Nov 2026 07:00:00 GMT"),
              art("Aの記事", "Mon, 09 Nov 2026 07:00:00 GMT"),
            ],
          },
        ],
        [
          "p:b",
          {
            fetched_at: "2026-11-11",
            items: [
              art("AとBが共演", "Tue, 10 Nov 2026 07:00:00 GMT"),
              art("無関係", "Wed, 11 Nov 2026 07:00:00 GMT"),
            ],
          },
        ],
      ],
      (_, items) => items.filter((a) => !a.title.startsWith("無関係"))
    )
    expect(merged.map((a) => [a.title, a.date, a.nodes])).toEqual([
      ["AとBが共演", "2026-11-10", ["p:a", "p:b"]],
      ["Aの記事", "2026-11-09", ["p:a"]],
    ])
  })
})

describe("buzzing", () => {
  const a = (date: string, nodes: string[]) => ({
    title: date,
    link: "",
    date,
    source: "",
    nodes,
  })
  it("期間内の記事数が多い順。写真のある芸人を優先する", () => {
    const list = buzzing(
      [
        a("2026-11-10", ["p:a", "p:b"]),
        a("2026-11-09", ["p:b"]),
        a("2026-11-08", ["p:c"]),
        a("2026-10-01", ["p:a", "p:a"]),
      ],
      { days: 7, hasPhoto: (id) => id !== "p:c" }
    )
    expect(list.map((x) => [x.id, x.count])).toEqual([
      ["p:b", 2],
      ["p:a", 1],
      ["p:c", 1],
    ])
  })
  it("記事がなければ空", () => {
    expect(buzzing([], { days: 7, hasPhoto: () => true })).toEqual([])
  })
})

describe("upcomingLives", () => {
  const live = (date: string, cast: string[], start = "19:00"): Live => ({
    date,
    start,
    title: `${date} ${cast.join()}`,
    venue: null,
    url: "",
    source: "",
    cast,
  })
  it("期間内の公演を日ごとにまとめ、出演者の点数が高い順に並べる", () => {
    const got = upcomingLives(
      [
        live("2026-12-10", ["p:a"]),
        live("2026-12-11", ["p:b"]),
        live("2026-12-11", ["p:a", "p:b"]),
        live("2026-12-12", []),
        live("2026-12-13", ["p:a"]),
        live("2026-12-14", ["p:a"]),
      ],
      { today: "2026-12-11", days: 3, score: () => 1 }
    )
    expect(
      [...got].map(([d, ls]) => [d, ls.map((l) => l.cast.length)])
    ).toEqual([
      ["2026-12-11", [2, 1]],
      ["2026-12-13", [1]],
    ])
  })
})

describe("birthdaysOn / ageOn / shortDate", () => {
  it("月日が一致する人だけを返す", () => {
    const people = [
      { id: 1, birth_date: "1980-12-11" },
      { id: 2, birth_date: "1980-12" },
      { id: 3, birth_date: null },
      { id: 4, birth_date: "1990-12-12" },
    ]
    expect(birthdaysOn(people, "2026-12-11").map((p) => p.id)).toEqual([1])
  })
  it("満年齢", () => {
    expect(ageOn("1980-12-11", "2026-12-11")).toBe(46)
    expect(ageOn("1980-12-12", "2026-12-11")).toBe(45)
  })
  it("曜日つきの短い日付", () => {
    expect(shortDate("2026-12-11")).toBe("12/11(金)")
  })
})
