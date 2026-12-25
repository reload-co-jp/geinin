import { expect, test } from "vitest"
import { parsePlots, themesOf } from "./ametalk"

const block = (title: string, plot: string, cast: string[]) =>
  `<div class=programdetail__item><a href=/program/1/2/></a><div class=item-wrap><div class=detail__ttl>${title} <div class=ttl__sub>2018年9月2日 テレビ朝日</div></div><p class=item-text>${plot}<ul class=talentlist>${cast
    .map((c) => `<li class=talentlist__item><a href=/person/1/>${c}</a>`)
    .join("")}</ul></div></div>`

test("回の題名・日付・出演者を取り出し、司会は除く", () => {
  expect(
    parsePlots(
      block("アメトーーク！「サウナ芸人」", "説明", ["蛍原徹", "甲", "乙"])
    )
  ).toEqual([
    {
      url: "https://thetv.jp/program/1/2/",
      title: "アメトーーク！「サウナ芸人」",
      date: "2018-09-02",
      themes: [{ name: "サウナ芸人", cast: ["甲", "乙"] }],
    },
  ])
})

test("複数のテーマの回は、説明に名前の出る人だけを各テーマに分ける", () => {
  const [e] = parsePlots(
    block(
      "「揚げ物芸人＆キャンプ芸人」",
      "「揚げ物芸人」では甲が語る。「キャンプ芸人」では乙が語る。",
      ["甲", "乙", "丙"]
    )
  )
  expect(e.themes).toEqual([
    { name: "揚げ物芸人", cast: ["甲"] },
    { name: "キャンプ芸人", cast: ["乙"] },
  ])
})

test("テーマの区切りと日付の ／ を取り違えない", () => {
  expect(themesOf("「楽天芸人／体当たり決定戦」")).toEqual([
    "楽天芸人",
    "体当たり決定戦",
  ])
  expect(themesOf("「12／30放送SP」")).toEqual(["12／30放送SP"])
})
