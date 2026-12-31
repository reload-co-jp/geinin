import { expect, test } from "vitest"
import {
  applyAliases,
  factPeriod,
  hasSubstance,
  isSameProgram,
  parseProgramInfo,
  programAliases,
  programDescription,
  type ProgramInfoDump,
} from "@/lib/program-info"
import type { ProgramsDump } from "@/lib/programs"

const wikitext = `{{複数の問題|出典の明記=2012年5月}}
{{基礎情報 テレビ番組
|番組名=番組X
|ジャンル=[[バラエティ番組]] / [[お笑い番組]]
|制作局=[[テレビ東京]]<!-- 注記 -->
|司会者=[[今田耕司]]<br />[[東野幸治]]<ref name="a">{{Cite web|title=x|url=y}}</ref>
|出演者={{Plainlist|
* [[千原兄弟]]
* [[大橋未歩]]（テレビ東京アナウンサー）ほか
* [[ハイヒール (お笑いコンビ)|ハイヒール]]・モモコ
* お笑い芸人10組 - 15組
}}
|番組名1=深夜時代
|放送時間1=日曜日 1:25 - 2:10
|放送期間1=[[2005年]][[4月3日]] - [[2008年]][[10月12日]]
|番組名2=ゴールデン時代
|放送期間2=2008年[[10月13日]] - [[2011年]][[9月14日]]
|放送回数2=120
|次作=[[番組Y]]
}}
''''番組X'''は、テレビ東京で放送されていた番組。`

test("番組の Infobox から事実項目だけを取り出す", () => {
  const f = parseProgramInfo("番組X", wikitext)!
  expect(f).toEqual({
    page: "番組X",
    genres: ["バラエティ番組", "お笑い番組"],
    stations: ["テレビ東京"],
    hosts: ["今田耕司", "東野幸治"],
    cast: ["千原兄弟", "大橋未歩", "ハイヒール・モモコ"],
    narrators: [],
    runs: [
      {
        label: "深夜時代",
        period: "2005年4月3日 - 2008年10月12日",
        time: "日曜日 1:25 - 2:10",
        count: null,
      },
      {
        label: "ゴールデン時代",
        period: "2008年10月13日 - 2011年9月14日",
        time: null,
        count: "120",
      },
    ],
    previous: null,
    next: "番組Y",
  })
  expect(factPeriod(f)).toBe("2005年 - 2011年")
  expect(hasSubstance(f)).toBe(true)
  expect(parseProgramInfo("リンカーン", "'''リンカーン'''は人名。")).toBe(null)
})

test("別の番組の記事へ転送される番組名は同じ番組とみなさない", () => {
  expect(isSameProgram("スッキリ!!", "スッキリ (テレビ番組)")).toBe(true)
  expect(
    isSameProgram("笑っていいとも!", "森田一義アワー 笑っていいとも!")
  ).toBe(true)
  expect(isSameProgram("オールスター後夜祭", "オールスター感謝祭")).toBe(false)
})

test("表記ゆれと同じ記事の番組名を、記事名か出演者の多い書き方にまとめる", () => {
  const item = (title: string, note: string | null = null) => ({
    title,
    note,
    status: null,
  })
  const programs: ProgramsDump = {
    fetched_at: "",
    none: [],
    nodes: {
      "p:a": {
        page: "A",
        items: [item("アメトーーク!"), item("アメトーーク！", "2010年")],
      },
      "p:b": { page: "B", items: [item("アメトーーク!")] },
      "p:c": { page: "C", items: [item("雨上がりのアメトーーク!")] },
    },
  }
  const facts = parseProgramInfo("アメトーーク!", wikitext)!
  const info: ProgramInfoDump = {
    fetched_at: "",
    none: [],
    programs: { "アメトーーク!": facts, "雨上がりのアメトーーク!": facts },
  }
  const aliases = programAliases(programs, info)
  expect(aliases).toEqual(
    new Map([
      ["アメトーーク！", "アメトーーク!"],
      ["雨上がりのアメトーーク!", "アメトーーク!"],
    ])
  )
  const { nodes } = applyAliases(programs, aliases)
  // 同じ人の2行は、時期の書かれた方だけを残す
  expect(nodes["p:a"].items).toEqual([item("アメトーーク!", "2010年")])
  expect(nodes["p:c"].items).toEqual([item("アメトーーク!")])
})

test("番組記事の事実があれば、説明文は局・期間・司会をそこから書く", () => {
  const f = parseProgramInfo("番組X", wikitext)!
  expect(
    programDescription(
      "番組X",
      [{ label: "出演中", otherName: "A", period: "TBS、2010年" }],
      f
    )
  ).toMatch(
    /^番組Xはテレビ東京で放送されたバラエティ番組。放送期間は2005年 - 2011年。司会は今田耕司、東野幸治。/
  )
})

test("番組の説明文は出演者の注記から局・時期を拾う", () => {
  expect(
    programDescription("番組X", [
      {
        label: "出演中",
        otherName: "A",
        period: "2016年12月7日 - 、TBSテレビ",
      },
      { label: "過去に出演", otherName: "B", period: "BS-TBS、2014年" },
      { label: "過去に出演", otherName: "C", period: "TBS" },
    ])
  ).toBe(
    "番組Xは主にTBSで放送されているテレビ番組。登録している芸人・コンビのうち3組の出演がWikipediaに記載されている（うち現在も出演中は1組）。記載のある出演時期は2014年〜2016年。現在の主な出演者はA。"
  )
})
