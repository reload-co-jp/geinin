import Link from "next/link"
import { FC } from "react"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { InArticleAd } from "@/components/in-article-ad"
import { nodeHref } from "@/lib/graph"
import {
  Calendar,
  css,
  dayHref,
  dayLabel,
  days,
  HREF,
  months,
  Names,
  NOTE,
  sameDayGroups,
  total,
  upcoming,
} from "./shared"

const SHOWN = 12
const [first, ...rest] = upcoming(7)
const most = days.toSorted((a, b) => b.people.length - a.people.length)[0]
const same = days.flatMap((d) =>
  sameDayGroups(d).map((g) => ({ ...g, day: d.day }))
)

export const metadata = {
  title: "芸人の誕生日一覧｜今日が誕生日の芸人・日付別カレンダー",
  description: `お笑い芸人${total.toLocaleString()}人の誕生日を1月1日から12月31日まで日付別にまとめた一覧。今日と今週が誕生日の芸人、メンバーの誕生日が同じコンビも掲載`,
  alternates: { canonical: HREF },
}

const Page: FC = () => (
  <div className="page bd-page">
    <style>{css}</style>
    <Breadcrumbs
      items={[
        ["トップ", "/"],
        ["誕生日別", HREF],
      ]}
    />
    <h1 className="page-title">芸人の誕生日一覧</h1>
    <p className="lead">
      お笑い芸人{total.toLocaleString()}人の誕生日を日付別にまとめています。
      {NOTE}生まれ年ごとの一覧は<Link href="/age/">年齢別芸人一覧</Link>
      をご覧ください。
    </p>
    <nav aria-label="月">
      <ul className="nd-chips">
        {months.map(([m]) => (
          <li key={m}>
            <a className="chip" href={`#m${m}`}>
              {m}月
            </a>
          </li>
        ))}
      </ul>
    </nav>

    <section>
      <h2>今日（{dayLabel(first.day)}）が誕生日の芸人</h2>
      <Names ps={first.people.slice(0, SHOWN)} />
      <p style={{ marginTop: ".6rem" }}>
        <Link href={dayHref(first.day)}>
          {dayLabel(first.day)}生まれの芸人{first.people.length}人を見る →
        </Link>
      </p>
    </section>

    <section>
      <h2>もうすぐ誕生日の芸人</h2>
      <ul>
        {rest.map((d) => (
          <li key={d.day}>
            <Link href={dayHref(d.day)}>{dayLabel(d.day)}</Link>{" "}
            {d.people
              .slice(0, 4)
              .map((p) => p.label)
              .join("、")}
            {d.people.length > 4 && ` ほか${d.people.length - 4}人`}
          </li>
        ))}
      </ul>
    </section>

    <InArticleAd />

    {months.map(([m, ds]) => (
      <section key={m} id={`m${m}`} style={{ scrollMarginTop: "7rem" }}>
        <h2>
          {m}月生まれの芸人（
          {ds.reduce((n, d) => n + d.people.length, 0).toLocaleString()}人）
        </h2>
        <Calendar days={ds} />
      </section>
    ))}
    <p>
      登録がいちばん多い日は
      <Link href={dayHref(most.day)}>{dayLabel(most.day)}</Link>の
      {most.people.length}人です。
    </p>

    <section>
      <h2>メンバーの誕生日が同じコンビ・グループ</h2>
      <p>双子や、偶然同じ日に生まれたメンバーがいる{same.length}組です。</p>
      <ul>
        {same.map((g) => (
          <li key={`${g.id} ${g.day}`}>
            <Link href={nodeHref(g.id)}>{g.name}</Link>（
            <Link href={dayHref(g.day)}>{dayLabel(g.day)}</Link>：
            {g.members.map((p) => p.label).join("・")}）
          </li>
        ))}
      </ul>
    </section>
  </div>
)

export default Page
