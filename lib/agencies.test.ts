import { describe, expect, it } from "vitest"
import { db } from "@/data/db"
import agencies from "@/data/agencies.json"
import notComedians from "@/data/not-comedians.json"
import {
  mergeAgencies,
  mergeAgencyBirths,
  parseBirths,
  type AgencyTalent,
} from "./agencies"

const talent = (t: Partial<AgencyTalent> & { name: string }): AgencyTalent => ({
  agency: "ohtapro",
  url: `https://example.com/${t.name}.html`,
  kana: null,
  members: [],
  ...t,
})
const merge = (...talents: AgencyTalent[]) =>
  mergeAgencies(db, { fetched_at: "2026-10-19", talents })

describe("mergeAgencies", () => {
  it("メンバーありはグループ、なしは個人として追加する", () => {
    const r = merge(
      talent({
        name: "テストコンビ",
        url: "https://example.com/combi.html",
        members: [
          { name: "甲", kana: "こう" },
          { name: "乙", kana: null },
        ],
      }),
      talent({ name: "テストピン", url: "https://example.com/pin/" })
    )
    const g = r.groups.find((g) => g.id === "ohtapro-combi")!
    expect(g).toMatchObject({ group_type: "combi", reading: "てすとこんび" })
    expect(
      r.memberships.filter((m) => m.group_id === g.id).map((m) => m.person_id)
    ).toEqual(["ohtapro-combi-1", "ohtapro-combi-2"])
    expect(r.people.find((p) => p.id === "ohtapro-pin")?.name).toBe(
      "テストピン"
    )
  })

  it("既存レコードは id を保って事務所と出典だけ補う", () => {
    const before = db.people.find((p) => p.agency_id === null)!
    const r = merge(talent({ name: before.name, members: null }))
    const after = r.people.find((p) => p.id === before.id)!
    expect(after.agency_id).toBe("ohtapro")
    expect(after.source_ids.at(-1)).toBe(`ohtapro:${before.name}`)
    expect(r.people.length).toBe(db.people.length)
  })

  it("distinct を付けた同名の別人は統合しない", () => {
    const before = db.people.find((p) => p.agency_id === null)!
    const r = merge(
      talent({
        name: before.name,
        url: "https://example.com/other/",
        distinct: true,
      })
    )
    expect(r.people.find((p) => p.id === before.id)?.agency_id).toBeNull()
    expect(r.people.find((p) => p.id === "ohtapro-other")?.name).toBe(
      before.name
    )
  })

  it("M-1 公式サイトの番号は事務所サイトの数字IDと区別する", () => {
    const r = merge(
      talent({ name: "テストM1", url: "https://www.m-1gp.com/combi/68.html" })
    )
    expect(r.people.find((p) => p.name === "テストM1")?.id).toBe(
      "ohtapro-m1-68"
    )
    expect(r.sources.at(-1)?.source_name).toBe(
      "M-1グランプリ 公式サイト「テストM1」"
    )
  })

  it("詳細未取得の新規は追加しない", () => {
    const r = merge(talent({ name: "未知の芸人", members: null }))
    expect(r.people.length).toBe(db.people.length)
  })
})

describe("parseBirths", () => {
  const page = (body: string) =>
    `<html><head><meta content="生年月日 1900年1月1日"></head><body>${body}</body></html>`

  it("個人ページは生年月日が1つだけのときに採る", () => {
    expect(
      parseBirths(page("<dt>生年月日</dt><dd>1995年9月18日</dd>"), ["赤プル"])
    ).toEqual({ 赤プル: "1995-09-18" })
    expect(
      parseBirths(
        page("生年月日：1995年9月18日 ／ 今日の誕生日 生年月日 2000年1月2日"),
        ["赤プル"]
      )
    ).toEqual({})
  })

  it("グループは直前に書かれたメンバーに割り当て、空白のゆれを許す", () => {
    expect(
      parseBirths(
        page(
          "名前 長瀬 弘人 ※写真左 生年月日 1987年10月14日 名前 阿部慎也 生年月日 1987年7月3日"
        ),
        ["長瀬弘人", "阿部 慎也"]
      )
    ).toEqual({ 長瀬弘人: "1987-10-14", "阿部 慎也": "1987-07-03" })
  })

  it("1つの欄に全員分が並ぶ表は左から順に割り当てる", () => {
    expect(
      parseBirths(
        page(
          "西川よしや 南部はやと 生年月日 1998年12月3日 1998年8月5日 血液型"
        ),
        ["西川よしや", "南部はやと"]
      )
    ).toEqual({ 西川よしや: "1998-12-03", 南部はやと: "1998-08-05" })
  })

  it("食い違う日付や、2人に同じ日付が割り当たるときは採らない", () => {
    expect(
      parseBirths(
        page("A太郎 生年月日 1990年1月1日 生年月日 1991年1月1日 B次郎"),
        ["A太郎", "B次郎"]
      )
    ).toEqual({})
  })
})

describe("mergeAgencyBirths", () => {
  it("出典を持つ芸人のうち生年月日が未登録の人にだけ補う", () => {
    const t = talent({
      name: "テストコンビ",
      members: [
        { name: "山田", kana: null },
        { name: "鈴木", kana: null },
      ],
    })
    const dump = { fetched_at: "2026-10-19", talents: [t] }
    const merged = mergeAgencyBirths(mergeAgencies(db, dump), dump, {
      fetched_at: "2026-12-14",
      pages: { [t.url]: { 山田: "1990-01-02" } },
    })
    const p = merged.people.find((p) => p.name === "山田")!
    expect(p.birth_date).toBe("1990-01-02")
    expect(merged.people.find((p) => p.name === "鈴木")!.birth_date).toBe(null)
  })
})

describe("芸人以外の除外リスト", () => {
  it("リストの人は取り込み結果に含まれない", () => {
    const urls = new Set(agencies.talents.map((t) => t.url))
    expect(notComedians.filter((t) => urls.has(t.url))).toEqual([])
  })
  it("同じ人を二重に登録しない", () => {
    expect(new Set(notComedians.map((t) => t.url)).size).toBe(
      notComedians.length
    )
  })
})
