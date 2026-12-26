import Link from "next/link"
import { FC } from "react"
import { FeatureShell, Related } from "@/app/tokushu/shell"
import { leaders, Section } from "@/app/tokushu/shared"
import { ChartFigure, CountChart } from "@/components/charts"
import { InArticleAd } from "@/components/in-article-ad"
import { featureMetadata } from "@/app/tokushu/feature"
import { nodeHref } from "@/lib/graph"
import {
  classmateFinalists,
  classmates,
  distribution,
  finalistGaps,
  finalists,
  gaps,
  HREF,
  over10,
  pairs,
  sameBirthday,
  TITLE,
  type Pair,
} from "./model"

const total = pairs.length.toLocaleString()
const DESCRIPTION = `2人の生年月日が分かるコンビ${total}組の年齢差ランキング。1位は${leaders(gaps)}の${gaps[0].value}歳差、賞レースの決勝経験コンビでは${leaders(finalistGaps)}の${finalistGaps[0].value}歳差。同い年・同学年のコンビ、生年月日が同じコンビも紹介。`

const meta = {
  href: HREF,
  title: TITLE,
  description: DESCRIPTION,
  published: "2026-12-24",
}
export const metadata = featureMetadata(meta)

const Names: FC<{ pairs: Pair[]; birth?: boolean }> = ({
  pairs: ps,
  birth,
}) => (
  <ul>
    {ps.map((p) => (
      <li key={p.id}>
        <Link href={nodeHref(p.id)}>{p.name}</Link>（
        {p.members.map((m) => m.name).join("・")}
        {birth && `、${p.members[0].birth.slice(0, 4)}年生まれ`}）
      </li>
    ))}
  </ul>
)

const Page = () => (
  <FeatureShell
    meta={meta}
    label="コンビの年齢差"
    lead={`2人とも生年月日が分かる活動中のコンビ${total}組を、年齢差の大きい順に並べました。`}
    points={[
      `年齢差が最も大きいのは${leaders(gaps)}の${gaps[0].value}歳差`,
      `賞レースの決勝に進んだコンビでは${leaders(finalistGaps)}の${finalistGaps[0].value}歳差`,
      `10歳以上離れたコンビは${over10.length}組`,
      `学年が同じコンビは${classmates.length.toLocaleString()}組、生年月日まで同じコンビは${sameBirthday.length}組`,
    ]}
    toc={[
      ["finalists", "決勝経験コンビの年齢差"],
      ["gap", "年の差コンビ"],
      ["classmates", "同学年コンビ"],
      ["birthday", "生年月日が同じ"],
      ["distribution", "年齢差の分布"],
    ]}
  >
    <Section
      id="finalists"
      title="賞レース決勝経験コンビの年齢差ランキング"
      rows={finalistGaps}
      unit="歳差"
    >
      <p>
        M-1グランプリやキングオブコントなど、当サイトに結果のある賞レースの決勝に進んだ
        {finalists.length}組に絞った順位です。
      </p>
    </Section>

    <InArticleAd />

    <Section id="gap" title="年の差コンビランキング" rows={gaps} unit="歳差">
      <p>
        アマチュアとしてM-1グランプリに出場した組や、親子のコンビも含みます。
      </p>
    </Section>

    <InArticleAd />

    <Section id="classmates" title="同い年（同学年）の決勝経験コンビ">
      <p>
        4月2日から翌年4月1日までを同じ学年として数えました。決勝経験のある
        {finalists.length}組のうち{classmateFinalists.length}
        組が同学年です。決勝に進んだ回数の多い順に並べています。
      </p>
      <Names pairs={classmateFinalists} birth />
    </Section>

    <Section id="birthday" title="生年月日が同じコンビ">
      <p>
        2人の生年月日がまったく同じコンビは{sameBirthday.length}
        組あります。双子のコンビを含みます。
      </p>
      <Names pairs={sameBirthday} birth />
    </Section>

    <Section id="distribution" title="コンビの年齢差の分布">
      <ChartFigure title="年齢差ごとの組数">
        <CountChart
          label="年齢差ごとのコンビの組数"
          unit="組"
          series={["組数"]}
          data={distribution}
          keyLabel={(k) => (k === "10" ? "10歳以上" : `${k}歳差`)}
          tickLabel={(k) => (k === "10" ? "10〜" : k)}
        />
      </ChartFigure>
      <p className="pf-small">0歳差は、誕生日の差が1年に満たない組です。</p>
    </Section>

    <section>
      <h2>集計の方法と出典</h2>
      <ul className="pf-small">
        <li>
          生年月日の出典は、各事務所の公式プロフィール、M-1グランプリ公式サイト、Wikipediaです。年齢を公表していない芸人のコンビは含みません。
        </li>
        <li>
          年齢差は、年上のメンバーが生まれた日から年下のメンバーが生まれた日までの満年数です。1年に満たない分は切り捨てています。
        </li>
        <li>
          同じ年数は同順位とし、次の順位は同順位の数だけ繰り下げます（1位・2位・2位・4位）。
        </li>
        <li>解散した組と、3人以上のグループは含みません。</li>
      </ul>
    </section>
    <Related
      links={[
        ["/age/", "年齢別の芸人一覧"],
        ["/birthday/", "誕生日別の芸人一覧"],
        ["/tokushu/height/", "芸人の身長ランキング"],
        ["/trio/", "トリオ芸人一覧"],
      ]}
    />
  </FeatureShell>
)

export default Page
