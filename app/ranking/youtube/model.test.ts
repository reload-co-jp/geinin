import { expect, test } from "vitest"
import { extraChannels } from "@/data/youtube-extra"
import { graph } from "@/lib/db"
import { all, byAgency, channels, ownersOf } from "./model"

test("登録者の多い順に、同じチャンネルを1回だけ載せる", () => {
  expect(new Set(channels.map((c) => c.url)).size).toBe(channels.length)
  channels.forEach((c, i) => {
    if (i)
      expect(c.subscribers).toBeLessThanOrEqual(channels[i - 1].subscribers)
    expect(c.name, c.title).toBeTruthy()
  })
  expect(all.length).toBeGreaterThan(150)
})

test("手入力のチャンネルは登録者数を取得済みで、持ち主の id が登録されている", () => {
  for (const e of extraChannels) {
    if (/^[pg]:/.test(e.owner))
      expect(graph.nodes.has(e.owner), e.owner).toBe(true)
    expect(
      channels.some((c) => c.url === e.url),
      e.owner
    ).toBe(true)
  }
})

const owner = (title: string) => channels.find((c) => c.title === title)?.name

test("個人のチャンネルとコンビのチャンネルを分ける", () => {
  expect(owner("かまいたちチャンネル")).toBe("かまいたち")
  expect(owner("中川家チャンネル")).toBe("中川家")
  expect(owner("せいじんトコ")).toBe("千原せいじ")
  // 別の組の公式ページに載っていたチャンネル
  expect(owner("さらば青春の光Official Youtube Channel")).toBe("さらば青春の光")
  expect(ownersOf("", ["p:sanma"])).toEqual(["p:sanma"])
})

test("本人のものでないチャンネルは載せない", () => {
  for (const c of channels)
    expect(c.title).not.toMatch(
      /スクウェア・エニックス|しくじり先生|コカ・コーラ/
    )
  expect(byAgency[0].agency).toBe("吉本興業")
})
