import { expect, test } from "vitest"
import { adSplit } from "./ad-split"

const items = (n: number) => Array.from({ length: n }, (_, i) => i)

test("短い一覧は分けない", () => {
  expect(adSplit(items(0), 100)).toEqual([[]])
  expect(adSplit(items(149), 100)).toHaveLength(1)
})

test("長い一覧は順番を保って等分する", () => {
  const parts = adSplit(items(250), 100)
  expect(parts.map((p) => p.length)).toEqual([84, 84, 82])
  expect(parts.flat()).toEqual(items(250))
})

test("広告は4つまで", () => {
  const parts = adSplit(items(5000), 100)
  expect(parts).toHaveLength(5)
  expect(parts.flat()).toEqual(items(5000))
})
