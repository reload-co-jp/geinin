import { expect, test } from "vitest"
import { graph } from "@/lib/db"
import { PROGRAMS } from "./data"
import { byArea, byDay, DAYS, daysLabel, minutes } from "./model"

const plain = (s: string) =>
  s
    .normalize("NFKC")
    .replace(/[\s・･]/g, "")
    .toLowerCase()

// 登録データの名前が、番組での名義と違う人
const RENAMED = [
  "岡田圭右（ますだおかだ） → ますだおかだ岡田",
  "増田英彦（ますだおかだ） → ますだおかだ増田",
  "有野晋哉（よゐこ） → よゐこ",
  "バッドナイス常田功 → バッドナイス常田",
  "酒井健太（アルコ＆ピース） → 酒井",
]

test("リンク先が登録済みで、書いた名前か組と一致する", () => {
  const wrong = PROGRAMS.flatMap((p) => p.who).flatMap(([name, id]) => {
    if (!id) return []
    const label = graph.nodes.get(id)?.label ?? ""
    const [person, act = person] = name.replace(/）$/, "").split("（")
    const ok =
      label &&
      (id.startsWith("g:") ? [person, act] : [person]).some(
        (n) => plain(n) === plain(label) || plain(`${act}${n}`) === plain(label)
      )
    return ok ? [] : [`${name} → ${label}`]
  })
  expect(new Set(wrong)).toEqual(new Set(RENAMED))
})

test("番組名が重複せず、曜日と時間の書き方が正しい", () => {
  const names = PROGRAMS.map((p) => p.name)
  expect(new Set(names).size).toBe(names.length)
  for (const p of PROGRAMS) {
    expect(p.days && [...p.days].every((d) => DAYS.includes(d)), p.name).toBe(
      true
    )
    expect(minutes(p.to) > minutes(p.from), p.name).toBe(true)
    expect(minutes(p.from) >= 300 && minutes(p.to) <= 1740, p.name).toBe(true)
  }
})

test("全番組が局別と曜日別の両方に載る", () => {
  expect(byArea.flatMap((a) => a.programs)).toHaveLength(PROGRAMS.length)
  expect(new Set(byDay.flatMap((d) => d.programs)).size).toBe(PROGRAMS.length)
})

test("連続する曜日をまとめる", () => {
  expect(daysLabel("月火水木")).toBe("月〜木")
  expect(daysLabel("月水")).toBe("月・水")
  expect(daysLabel("土")).toBe("土")
})
