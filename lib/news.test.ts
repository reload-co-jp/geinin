import { mkdtempSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterEach, describe, expect, it } from "vitest"
import {
  formatFetchedAt,
  mergeArticles,
  needsRefresh,
  newArticles,
  newsRssUrl,
  newsSince,
  refreshDaysOf,
  newsShardOf,
  newsStore,
  readNewsShard,
  writeNewsShard,
  relevantNews,
} from "@/lib/news"

const article = (pubDate: string) => ({
  title: pubDate,
  link: "https://example.com",
  pubDate,
  source: "例",
})

describe("newsShardOf", () => {
  it("同じノードIDは常に同じ 00〜ff のシャードになる", () => {
    expect(newsShardOf("g:downtown")).toMatch(/^[0-9a-f]{2}$/)
    expect(newsShardOf("g:downtown")).toBe(newsShardOf("g:downtown"))
  })
})

describe("newsStore", () => {
  let dir = ""
  afterEach(() => rmSync(dir, { recursive: true, force: true }))

  it("シャードからノードの記事を新しい順に引き、未取得なら null を返す", () => {
    dir = mkdtempSync(join(tmpdir(), "news-"))
    const shard = newsShardOf("g:a")
    writeNewsShard(dir, shard, {
      "g:a": {
        fetched_at: "2026-11-12T03:00:00.000Z",
        items: [
          article("Mon, 09 Nov 2026 00:00:00 GMT"),
          article("Tue, 10 Nov 2026 00:00:00 GMT"),
        ],
      },
    })
    // Prettier と同じ整形で書き出し、読み書きしても差分が出ない
    const path = join(dir, `${shard}.json`)
    const written = readFileSync(path, "utf8")
    expect(written).toBe(`${JSON.stringify(JSON.parse(written), null, 2)}\n`)
    writeNewsShard(dir, shard, readNewsShard(dir, shard))
    expect(readFileSync(path, "utf8")).toBe(written)
    const find = newsStore(dir, 1)
    expect(find("g:a")).toEqual({
      fetched_at: "2026-11-12T03:00:00.000Z",
      items: [article("Tue, 10 Nov 2026 00:00:00 GMT")],
    })
    expect(find("g:missing")).toBeNull()
  })
})

describe("formatFetchedAt", () => {
  it("日本時間の日時にし、日付だけのものはそのまま返す", () => {
    expect(formatFetchedAt("2026-11-12T03:04:05.000Z")).toBe("2026-11-12 12:04")
    expect(formatFetchedAt("2026-11-11")).toBe("2026-11-11")
  })
})

describe("needsRefresh", () => {
  const now = new Date("2026-11-12T00:00:00Z")
  it("未取得か、指定日数以上経っていれば再取得する", () => {
    expect(needsRefresh(null, now, 7)).toBe(true)
    expect(needsRefresh("2026-11-06T00:00:00Z", now, 7)).toBe(false)
    expect(needsRefresh("2026-11-05T00:00:00Z", now, 7)).toBe(true)
  })
})

describe("relevantNews", () => {
  const a = (title: string) => ({
    title,
    link: "https://example.com/",
    pubDate: "Thu, 12 Nov 2026 00:00:00 GMT",
    source: "test",
  })
  it("短い名前は関係者名かお笑いの語も見出しにある記事だけ残す", () => {
    const items = [
      a("自動水質検査キット市場の成長見通し"),
      a("南京町宮殿・水質が新ネタを披露"),
      a("水質（南京町宮殿）の単独公演"),
    ]
    expect(
      relevantNews(items, "水質", ["南京町宮殿"]).map((x) => x.title)
    ).toEqual([
      "南京町宮殿・水質が新ネタを披露",
      "水質（南京町宮殿）の単独公演",
    ])
  })
  it("長い名前は見出しにあれば残し、名前の無い記事は除く", () => {
    const items = [a("ヒラモトアイナがドラマ出演"), a("別の話題")]
    expect(relevantNews(items, "ヒラモトアイナ").map((x) => x.title)).toEqual([
      "ヒラモトアイナがドラマ出演",
    ])
  })
  it("半角カナの名前でも全角の見出しに一致する", () => {
    expect(relevantNews([a("レナチョ、お笑いライブ")], "ﾚﾅﾁｮ")).toHaveLength(1)
  })
})

describe("mergeArticles", () => {
  const a = (title: string, link: string, pubDate: string) => ({
    title,
    link,
    pubDate,
    source: "例",
  })
  it("前回までの記事を残し、同じ記事は新しく取得した方を使って新しい順に並べる", () => {
    const old = [
      a("古い記事", "https://example.com/1", "Mon, 09 Nov 2026 00:00:00 GMT"),
      a("重複", "https://example.com/2", "Tue, 10 Nov 2026 00:00:00 GMT"),
    ]
    const fresh = [
      a("新しい記事", "https://example.com/3", "Thu, 10 Dec 2026 00:00:00 GMT"),
      a("重複", "https://example.com/2b", "Tue, 10 Nov 2026 00:00:00 GMT"),
    ]
    expect(mergeArticles(old, fresh).map((x) => x.link)).toEqual([
      "https://example.com/3",
      "https://example.com/2b",
      "https://example.com/1",
    ])
  })
})

describe("差分取得", () => {
  const a = (title: string, pubDate: string) => ({
    title,
    link: `https://example.com/${title}`,
    pubDate,
    source: "例",
  })
  it("前回の取得日の2日前から検索し、未取得なら全期間を検索する", () => {
    expect(newsSince("2026-12-22T08:00:00.000Z")).toBe("2026-12-20")
    expect(newsSince(null)).toBeNull()
    expect(newsRssUrl("a", "2026-12-20")).toContain("q=a%20after%3A2026-12-20&")
    expect(newsRssUrl("a", null)).toContain("q=a&")
  })
  it("保存済みの記事と、検索範囲より古い記事を除く", () => {
    const old = a("保存済み", "Mon, 21 Dec 2026 00:00:00 GMT")
    const fresh = a("新着", "Tue, 22 Dec 2026 00:00:00 GMT")
    const stale = a("範囲外", "Thu, 23 Dec 2021 00:00:00 GMT")
    const moved = { ...old, link: "https://example.com/moved" }
    expect(
      newArticles([old], [fresh, moved, old, stale], "2026-12-20")
    ).toEqual([fresh])
    expect(newArticles([old], [stale])).toEqual([stale])
  })
  it("本人の記事が新しいほど短い間隔で取り直す", () => {
    const now = new Date("2026-12-23T00:00:00Z")
    const days = (d: string) => refreshDaysOf([a("記事", d)], now)
    expect(days("Tue, 22 Dec 2026 00:00:00 GMT")).toBe(7)
    expect(days("Sun, 01 Nov 2026 00:00:00 GMT")).toBe(14)
    expect(days("Wed, 01 Jan 2025 00:00:00 GMT")).toBe(30)
    expect(refreshDaysOf([], now)).toBe(30)
  })
})
