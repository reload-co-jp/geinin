import { expect, test } from "vitest"
import {
  mergeM1Formation,
  mergeM1Members,
  mergeM1Prelims,
  parseM1Members,
  prelimPeers,
  resolver,
  stageRank,
  type M1Prelim,
} from "@/lib/m1"
import type { Db, Group } from "@/lib/types"

const URL_A = "https://www.m-1gp.com/combi/1.html"
const group = (
  id: string,
  name: string,
  extra: Partial<Group> = {}
): Group => ({
  id,
  name,
  reading: name,
  aliases: [],
  group_type: "combi",
  formation_date: null,
  dissolution_date: null,
  agency_id: null,
  activity_status: null,
  source_ids: [],
  ...extra,
})
const base: Db = {
  sources: [
    {
      id: "s-a",
      source_name: "M-1",
      source_url: URL_A,
      source_type: "official",
      published_at: null,
      checked_at: null,
    },
  ],
  agencies: [],
  people: [],
  groups: [
    group("a", "エー", { source_ids: ["s-a"] }),
    group("b", "ビー"),
    group("c", "シー", { formation_date: "2010" }),
    group("d1", "同名"),
    group("d2", "同名"),
  ],
  memberships: [],
  relationships: [],
  competitionResults: [],
}

test("結成年は出典URLか一意な名前で照合し、未登録のときだけ補う", () => {
  const db = mergeM1Formation(base, {
    fetched_at: "2026-11-01",
    year: 2026,
    formed: {
      [URL_A]: { name: "別表記", year: 2020 },
      "https://www.m-1gp.com/combi/2.html": { name: "ビー", year: 2019 },
      "https://www.m-1gp.com/combi/3.html": { name: "シー", year: 2018 },
      "https://www.m-1gp.com/combi/4.html": { name: "同名", year: 2017 },
    },
  })
  expect(db.groups.map((g) => g.formation_date)).toEqual([
    "2020",
    "2019",
    "2010",
    null,
    null,
  ])
})

const prelim = (url: string, name: string, extra: Partial<M1Prelim> = {}) => ({
  year: 2026,
  stage: "2回戦" as const,
  url,
  name,
  date: "2026-09-01",
  venue: "会場X",
  source_url: "https://www.m-1gp.com/news/2.html",
  ...extra,
})

test("予選の進出を成績に加え、同じ日・会場の組を引ける", () => {
  const dump = {
    fetched_at: "2026-11-01",
    results: [
      prelim(URL_A, "エー"),
      prelim(URL_A, "エー"),
      prelim("https://www.m-1gp.com/combi/2.html", "ビー"),
      prelim("https://www.m-1gp.com/combi/5.html", "未登録"),
      prelim(URL_A, "エー", { stage: "3回戦", venue: "会場Y" }),
    ],
  }
  const db = mergeM1Prelims(base, dump)
  expect(db.competitionResults.map((r) => [r.entrant_id, r.stage])).toEqual([
    ["g:a", "2回戦"],
    ["g:b", "2回戦"],
    ["g:a", "3回戦"],
  ])
  const peers = prelimPeers(db, dump)
  expect(peers("g:a").map((p) => [p.prelim.stage, p.ids])).toEqual([
    ["3回戦", []],
    ["2回戦", ["g:b"]],
  ])
  expect(stageRank("3回戦")).toBeGreaterThan(stageRank("2回戦"))
})

test("コンビとメンバーが同じ出典 URL を持つときはコンビを引く", () => {
  const person = {
    id: "a-1",
    name: "メンバー",
    reading: "めんばー",
    source_ids: ["s-a"],
  } as unknown as Db["people"][number]
  const find = resolver({ ...base, people: [person] })
  expect(find(URL_A, "エー")?.id).toBe("a")
})

test("parseM1Members はメンバー欄の名前・フリガナ・生年月日・出身を読む", () => {
  const html = `<div class="member-list-con">
    <dl><dt>名前</dt><dd>岸大誠</dd><dt>フリガナ</dt><dd>キシタイセイ</dd><dt>生年月日</dt><dd>1998年01月18日</dd><dt>出身</dt><dd>福井県</dd></dl>
  </div><div class="member-list-con">
    <dl><dt>名前</dt><dd>國澤英二</dd><dt>フリガナ</dt><dd>クニサワエイジ</dd><dt>生年月日</dt><dd></dd><dt>出身</dt><dd>アメリカ</dd></dl>
  </div>`
  expect(parseM1Members(html)).toEqual([
    {
      name: "岸大誠",
      kana: "キシタイセイ",
      birth: "1998-01-18",
      from: "福井県",
    },
    { name: "國澤英二", kana: "クニサワエイジ", birth: null, from: null },
  ])
})

test("mergeM1Members は組のメンバーと名前か読みが一致する未登録の人にだけ補う", () => {
  const person = (
    id: string,
    name: string,
    reading: string,
    birth_date: string | null = null
  ) => ({
    id,
    name,
    reading,
    aliases: [],
    agency_id: null,
    debut_date: null,
    birth_date,
    training_school: null,
    training_school_term: null,
    biography: null,
    activity_status: null,
    source_ids: [],
  })
  const member = (person_id: string) => ({
    person_id,
    group_id: "a",
    role: null,
    start_date: null,
    end_date: null,
    status: "current" as const,
  })
  const db = mergeM1Members(
    {
      ...base,
      people: [
        person("x", "岸 大誠", "きしたいせい"),
        person("y", "くにさわ", "くにさわえいじ"),
        person("z", "既存", "きぞん", "1980-01-01"),
      ],
      memberships: [member("x"), member("y"), member("z")],
    },
    {
      fetched_at: "2026-12-14",
      pages: {
        [URL_A]: {
          name: "エー",
          members: [
            { name: "岸大誠", kana: "キシタイセイ", birth: "1998-01-18" },
            { name: "國澤英二", kana: "クニサワエイジ", birth: "1995-09-23" },
            { name: "既存", kana: "キゾン", birth: "1999-09-09" },
          ],
        },
      },
    }
  )
  expect(db.people.map((p) => p.birth_date)).toEqual([
    "1998-01-18",
    "1995-09-23",
    "1980-01-01",
  ])
})
