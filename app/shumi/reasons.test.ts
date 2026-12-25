import { expect, test } from "vitest"
import { topicBySlug, topics } from "./model"
import {
  appearancesOf,
  onlyOnTv,
  peopleOf,
  profileReason,
  reasonsOf,
} from "./reasons"

test("載せている全員に、公式プロフィールの理由が付く", () => {
  for (const t of topics)
    for (const m of t.members) expect(profileReason(m)).toMatch(/欄に「.+」/)
  expect(profileReason({ skills: ["野球"], hobbies: ["野球観戦"] })).toBe(
    "特技欄に「野球」、趣味欄に「野球観戦」"
  )
})

test("趣味ではないテーマの回を根拠にしない", () => {
  const themes = topics.flatMap((t) => appearancesOf(t).map((a) => a.theme))
  expect(themes.length).toBeGreaterThan(30)
  expect(themes.join()).not.toMatch(
    /絵心ない|踊りたくない|パチンコバイト|熊元プロレス|飲めない/
  )
})

test("番組だけの芸人は、公式プロフィールで載る芸人と重ならない", () => {
  for (const t of topics) {
    const ids = new Set(t.members.map((m) => m.id))
    for (const p of onlyOnTv(t)) {
      expect(ids.has(p.id)).toBe(false)
      expect(p.appearances.length).toBeGreaterThan(0)
    }
  }
})

test("登録のない名前からは誰も引かない", () => {
  expect(peopleOf("登録のない名前")).toEqual([])
})

test("他事務所の芸人のページにも、番組を理由に入口が出る", () => {
  const t = topicBySlug.get("yakyu")!
  const { id } = onlyOnTv(t)[0]
  const reason = reasonsOf(id).find((r) => r.topic === t)
  expect(reason?.member).toBeNull()
  expect(reason?.tv.length).toBeGreaterThan(0)
})
