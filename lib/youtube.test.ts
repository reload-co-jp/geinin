import { describe, expect, it } from "vitest"
import {
  channelUrls,
  parseSubscribers,
  subscribersOf,
  youtubeIndex,
} from "@/lib/youtube"

describe("channelUrls", () => {
  it("チャンネルだけを正規化して重複なく返す", () => {
    const html = `
      <a href="https://www.youtube.com/channel/UCyHitknXMENfN5LxV87flHQ/">a</a>
      <a href="https://youtube.com/channel/UCyHitknXMENfN5LxV87flHQ">b</a>
      <a href="https://www.youtube.com/@kamaitachi?si=x">c</a>
      <a href="https://www.youtube.com/watch?v=abc">d</a>`
    expect(channelUrls(html)).toEqual([
      "https://www.youtube.com/channel/UCyHitknXMENfN5LxV87flHQ",
      "https://www.youtube.com/@kamaitachi",
    ])
  })
})

describe("parseSubscribers", () => {
  it.each([
    ["チャンネル登録者数 5.09万人", 50900],
    ["チャンネル登録者数 1.2億人", 120000000],
    ["チャンネル登録者数 1,234人", 1234],
    ["非公開", null],
  ])("%s → %s", (text, n) => expect(parseSubscribers(text)).toBe(n))
})

describe("subscribersOf", () => {
  it("おすすめチャンネルではなく、ページ自身の登録者数を読む", () => {
    const html = `{"a":"チャンネル登録者数 213万人"},{"content":"チャンネル登録者数 243万人、2159 本の動画"}`
    expect(subscribersOf(html)).toBe(2430000)
  })
  it("以前の表記も読み、見つからなければ null", () => {
    expect(
      subscribersOf(
        `"metadataParts":[{"text":{"content":"チャンネル登録者数 5.09万人"}`
      )
    ).toBe(50900)
    expect(subscribersOf(`"チャンネル登録者数 213万人"`)).toBeNull()
  })
})

describe("youtubeIndex", () => {
  it("多数のページに載る共有チャンネルを除く", () => {
    const own = { url: "own", title: "本人", subscribers: 1 }
    const shared = { url: "shared", title: "事務所", subscribers: 2 }
    const pages = Object.fromEntries(
      [...Array(15)].map((_, i) => [`a:${i}`, ["shared"]])
    )
    const find = youtubeIndex({
      fetched_at: "2026-10-24",
      pages: { ...pages, "b:0": ["own", "shared"], "b:1": ["own"] },
      channels: { own, shared },
    })
    expect(find(["b:0", "b:1", "wiki"])).toEqual([own])
  })
})
