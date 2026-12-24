import Link from "next/link"
import { notFound } from "next/navigation"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { InArticleAd } from "@/components/in-article-ad"
import { nodeHref } from "@/lib/graph"
import {
  Calendar,
  css,
  dayHref,
  dayLabel,
  days,
  findDay,
  HREF,
  months,
  Names,
  NOTE,
  sameDayGroups,
} from "../shared"

type Props = { params: Promise<{ day: string }> }

export const generateStaticParams = () => days.map(({ day }) => ({ day }))

export const generateMetadata = async ({ params }: Props) => {
  const d = findDay((await params).day)
  if (!d) return {}
  const label = dayLabel(d.day)
  return {
    title: `${label}生まれの芸人一覧｜${label}が誕生日のお笑い芸人${d.people.length}人`,
    description: `${label}が誕生日のお笑い芸人${d.people.length}人の一覧。${d.people
      .slice(0, 8)
      .map((p) => p.label)
      .join(
        "・"
      )}${d.people.length > 8 ? "ほか" : ""}。生まれ年と年齢、所属コンビも掲載`,
    alternates: { canonical: dayHref(d.day) },
  }
}

const Page = async ({ params }: Props) => {
  const d = findDay((await params).day)
  if (!d) notFound()
  const label = dayLabel(d.day)
  const i = days.indexOf(d)
  // 12月31日の次は1月1日
  const prev = days.at(i - 1)!
  const next = days[(i + 1) % days.length]
  const month = Number(d.day.slice(0, 2))
  const births = d.people.map((p) => p.birth).toSorted()
  // 生年月日がまったく同じ芸人
  const twins = [...Map.groupBy(d.people, (p) => p.birth)]
    .filter(([, ps]) => ps.length > 1)
    .toSorted(([a], [b]) => (a < b ? -1 : 1))
  const groups = sameDayGroups(d)
  return (
    <div className="page bd-page">
      <style>{css}</style>
      <Breadcrumbs
        items={[
          ["トップ", "/"],
          ["誕生日別", HREF],
          [`${label}生まれ`, dayHref(d.day)],
        ]}
      />
      <h1 className="page-title">
        {label}生まれの芸人
        <span style={{ color: "var(--muted)", fontWeight: "normal" }}>
          {" "}
          {d.people.length}人
        </span>
      </h1>
      <p>
        {label}が誕生日のお笑い芸人は、
        {d.people
          .slice(0, 3)
          .map((p) => p.label)
          .join("、")}
        など{d.people.length}人です。最年長は{births[0].slice(0, 4)}
        年生まれ、最年少は{births.at(-1)!.slice(0, 4)}年生まれです。
      </p>
      <p className="lead">{NOTE}</p>
      <Names ps={d.people} />

      {groups.length > 0 && (
        <section>
          <h2>メンバーの誕生日が同じコンビ・グループ</h2>
          <ul>
            {groups.map((g) => (
              <li key={g.id}>
                <Link href={nodeHref(g.id)}>{g.name}</Link>（
                {g.members.map((p) => p.label).join("・")}）
              </li>
            ))}
          </ul>
        </section>
      )}
      {twins.length > 0 && (
        <section>
          <h2>生年月日がまったく同じ芸人</h2>
          <ul>
            {twins.map(([birth, ps]) => (
              <li key={birth}>
                <Link href={`/age/${birth.slice(0, 4)}/`}>
                  {birth.slice(0, 4)}年
                </Link>
                {label}：{ps.map((p) => p.label).join("・")}
              </li>
            ))}
          </ul>
        </section>
      )}

      <InArticleAd />
      <section>
        <h2>{month}月の誕生日カレンダー</h2>
        <Calendar
          days={months.find(([m]) => m === month)![1]}
          current={d.day}
        />
      </section>
      <nav
        aria-label="前後の日"
        style={{
          display: "flex",
          justifyContent: "space-between",
          fontSize: ".85rem",
        }}
      >
        <Link href={dayHref(prev.day)}>← {dayLabel(prev.day)}生まれ</Link>
        <Link href={HREF}>誕生日一覧</Link>
        <Link href={dayHref(next.day)}>{dayLabel(next.day)}生まれ →</Link>
      </nav>
    </div>
  )
}

export default Page
