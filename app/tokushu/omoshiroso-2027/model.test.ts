import { expect, test } from "vitest"
import { db, graph } from "@/lib/db"
import { acts, history } from "./data"
import { cast, picks } from "./model"

test("出演者は12組で、登録のある組は名前が一致する", () => {
  expect(acts).toHaveLength(12)
  for (const a of acts)
    if (a.nodeId) expect(graph.nodes.get(a.nodeId)?.label).toBe(a.name)
  expect(acts.filter((a) => !a.nodeId).map((a) => a.name)).toEqual(["マサムネ"])
})

test("予想の印は1組ずつで、理由を添える", () => {
  expect(picks.map((p) => p.mark)).toEqual(["本命", "対抗", "単穴", "大穴"])
  for (const p of picks) expect(p.reason).toBeTruthy()
})

test("本文で触れた成績は登録データと食い違わない", () => {
  const best = (name: string) => cast.find((c) => c.name === name)?.best
  expect(best("おむかいの葉っぱ洋食店")).toContain(
    "キングオブコント 準決勝（2026年）"
  )
  expect(best("伝書鳩")).toContain("キングオブコント 準決勝（2023年）")
  expect(best("太鵬")).toBe("M-1 準々決勝（2024・2025・2026年）")
  expect(best("ミケネ系")).toBe("M-1 準々決勝（2026年）")
  expect(best("ふゆう空間")).toBe("M-1 準々決勝（2026年）")
  expect(best("エグい速さ")).toContain("ABCお笑いグランプリ 決勝（2026年）")
})

test("歴代優勝者は賞レースの登録と一致する", () => {
  expect(
    db.competitionResults
      .filter((r) => r.competition_name === "おもしろ荘" && r.rank === 1)
      .filter((r) => r.year <= 2026)
      .toSorted((a, b) => b.year - a.year)
      .map((r) => [r.year, r.entrant_id])
  ).toEqual(history.map((h) => [h.year, h.nodeId]))
  // 優勝したアリはサンミュージック所属。吉本興業の同名の芸人とは別人
  expect(graph.nodes.get("p:sunmusic-ali")?.agencyId).toBe("sunmusic")
})
