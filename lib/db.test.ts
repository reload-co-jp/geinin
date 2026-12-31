import { expect, test } from "vitest"
import { agencyProfiles } from "@/data/agency-profiles"
import {
  agencyIndexable,
  agencyListed,
  db,
  edgeIndex,
  isNoindex,
  isThin,
  nodeInfo,
  programFactsOf,
  programIds,
  raceStagesOf,
} from "@/lib/db"
import { relationSummary } from "@/lib/node-info"
import { hasSubstance } from "@/lib/program-info"

test("biography 未登録なら登録データから紹介文を組み立てる", () => {
  const g = db.groups.find((g) => g.name === "ココリコ")!
  const info = nodeInfo(`g:${g.id}`)!
  expect(info.biography).toBe(
    "ココリコは、吉本興業所属のお笑いコンビ。1992年5月結成。"
  )
  expect(relationSummary(info)).toBe("メンバーは遠藤章造・田中直樹。")
  const p = db.people.find((p) => p.name === "松本人志")!
  expect(nodeInfo(`p:${p.id}`)?.biography).toContain(
    "1963年9月8日生まれ。NSC大阪1期出身。"
  )
  expect(nodeInfo(`p:${p.id}`)?.facts).toContainEqual([
    "経歴",
    "1982年 NSC大阪校 1期生",
  ])
})

test("情報の少ないページだけを isThin とする", () => {
  const p = db.people.find((p) => p.name === "松本人志")!
  expect(isThin(`p:${p.id}`)).toBe(false)
  const g = db.groups.find((g) => g.name === "ココリコ")!
  expect(isThin(`g:${g.id}`)).toBe(false)
  // 所属コンビへのリンクしか無い芸人
  expect(isThin("p:raffine-m1-130-1")).toBe(true)
  // M-1 エントリー一覧から取り込んだだけのコンビ（メンバーと1回戦の出場のみ）
  const g2 = nodeInfo("g:yoshimoto-m1-45195")!
  expect(g2.links.every((l) => l.kind === "member")).toBe(true)
  expect(isThin("g:yoshimoto-m1-45195")).toBe(true)
  const cast = (id: string) => (edgeIndex.get(id) ?? []).length
  // 出演が2組だけの番組は、番組記事の事実がそろっているときだけ検索に出す
  for (const id of programIds.filter((id) => cast(id) < 3)) {
    const facts = programFactsOf(id)
    if (!isThin(id)) expect(facts && hasSubstance(facts)).toBe(true)
  }
  expect(isThin("x:m1-2001")).toBe(false)
})

test("芸人・コンビとのつながりがあるページは isThin でも noindex にしない", () => {
  // 検索流入のある isThin ページ（Search Console 2026年11月）
  expect(isThin("p:maseki-m1-30074-1")).toBe(true)
  expect(isNoindex("p:maseki-m1-30074-1")).toBe(false)
  // 同じく検索流入のあったコンビ。M-1 の3回戦に出ているので isThin ではない
  expect(
    nodeInfo("g:yoshimoto-m1-41816")!.results.map((r) => r.stage)
  ).toContain("3回戦")
  expect(isThin("g:yoshimoto-m1-41816")).toBe(false)
  const lonely = db.people.find(
    (p) =>
      isThin(`p:${p.id}`) &&
      !(edgeIndex.get(`p:${p.id}`) ?? []).some((e) =>
        /^[pg]:/.test(e.source === `p:${p.id}` ? e.target : e.source)
      )
  )
  if (lonely) expect(isNoindex(`p:${lonely.id}`)).toBe(true)
  const thinProgram = programIds.find(isThin)
  if (thinProgram) expect(isNoindex(thinProgram)).toBe(true)
})

test("事務所サイトの URL 由来の id にURL に使えない文字を含めない", () => {
  const bad = (id: string) => !/^[\w.-]+$/.test(id)
  expect(db.people.filter((p) => bad(p.id))).toEqual([])
  expect(db.groups.filter((g) => bad(g.id))).toEqual([])
})

test("事務所ページには isThin でない芸人・コンビだけを載せる", () => {
  const { groups, people } = agencyListed("yoshimoto")
  expect(groups.some((g) => g.name === "ココリコ")).toBe(true)
  expect(groups.some((g) => g.id === "yoshimoto-m1-45195")).toBe(false)
  expect(people.every((p) => !isThin(`p:${p.id}`))).toBe(true)
  expect(agencyIndexable("yoshimoto")).toBe(true)
}, 60_000)

test("2組以上が所属する事務所ページだけを検索に出す", () => {
  const ids = new Set(db.agencies.map((a) => a.id))
  for (const id of Object.keys(agencyProfiles)) {
    expect(ids.has(id), id).toBe(true)
    expect(agencyIndexable(id), id).toBe(true)
  }
  // 登録はどちらも M-1 のエントリー情報だけ。2組と1組
  expect(agencyIndexable("artemis")).toBe(true)
  expect(agencyIndexable("always")).toBe(false)
}, 60_000)

test("開催ページには決勝に届かなかった準決勝進出組を載せる", () => {
  const stages = raceStagesOf("M-1グランプリ", 2025)
  const semi = stages.find((s) => s.stage === "準決勝")!
  expect(semi.entrants.length).toBeGreaterThan(10)
  const finalists = db.competitionResults
    .filter(
      (r) =>
        r.competition_name === "M-1グランプリ" &&
        r.year === 2025 &&
        r.stage === "決勝"
    )
    .map((r) => r.entrant_id)
  expect(semi.entrants.some((e) => finalists.includes(e.id))).toBe(false)
  // 先の段階から並ぶ
  expect(stages.map((s) => s.stage)).toEqual(
    ["敗者復活戦", "準決勝", "準々決勝"].filter((x) =>
      stages.some((s) => s.stage === x)
    )
  )
})

test("放送の終わった番組には出演中の芸人を出さない", () => {
  const id = programIds.find((id) => id === "v:有吉の壁")!
  const info = nodeInfo(id)!
  expect(info.links.some((l) => l.label === "出演中")).toBe(false)
  expect(info.biography).not.toContain("現在も出演中")
})
