import { expect, test } from "vitest"
import {
  cleanWikitext,
  extractPrograms,
  programDescription,
} from "@/lib/programs"

const wikitext = `== 出演 ==
=== テレビ番組 ===
==== レギュラー番組 ====
'''現在の出演番組'''
* [[ダウンタウンのガキの使いやあらへんで!]]（1997年2月9日 - 、日本テレビ系）- '''レギュラー'''
'''過去の出演番組'''
* [[DABO銀]]（1995年4月3日 - 1996年3月25日、[[テレビ朝日]]）<ref>{{Cite web|title=x}}</ref>
* [[フジテレビジョン|フジテレビ]]
** [[笑っていいとも!増刊号]]
==== ドラマ ====
* [[明日があるさ]]（2001年、日本テレビ）
=== ラジオ ===
* ラジオ番組（2000年 - ）
`

test("テレビ・バラエティ節の番組だけを、出演中・終了つきで取り出す", () => {
  expect(extractPrograms(wikitext)).toEqual([
    {
      title: "ダウンタウンのガキの使いやあらへんで!",
      note: "1997年2月9日 - 、日本テレビ系",
      status: "current",
    },
    {
      title: "DABO銀",
      note: "1995年4月3日 - 1996年3月25日、テレビ朝日",
      status: "past",
    },
    { title: "笑っていいとも!増刊号", note: null, status: "past" },
  ])
})

test("リンク・参照・テンプレートを外す", () => {
  expect(
    cleanWikitext("[[A|B]]と[[C]]<ref name=x/>{{small|{{x}}}}'''D'''")
  ).toBe("BとCD")
})

test("局名だけの行は除き、局名を含む番組名は残す", () => {
  expect(
    extractPrograms("=== テレビ ===\n* TBS\n* [[24時間テレビ]]（日本テレビ）")
  ).toEqual([{ title: "24時間テレビ", note: "日本テレビ", status: null }])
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

test("テレビの節の下を現在・過去に分けた記事も読み、ほかの節の現在・過去は拾わない", () => {
  const text = `== 出演番組 ==
=== テレビ ===
==== 現在 ====
* [[番組その1]]（テレビ朝日）
==== 過去 ====
* [[番組その2]]（TBS）
=== ラジオ ===
==== 過去 ====
* [[ラジオその1]]（ニッポン放送）
`
  expect(extractPrograms(text).map((p) => [p.title, p.status])).toEqual([
    ["番組その1", "current"],
    ["番組その2", "past"],
  ])
})
