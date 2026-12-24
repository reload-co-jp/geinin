import Link from "next/link"
import { FC } from "react"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { InArticleAd } from "@/components/in-article-ad"
import { nodeHref } from "@/lib/graph"
import { bloodHref, combinations, HREF, pairTotal, total, types } from "./model"

const SHOWN = 12
const PAIRS_SHOWN = 8

export const metadata = {
  title: "血液型別の芸人一覧｜A型・B型・O型・AB型のお笑い芸人",
  description: `吉本興業の公式プロフィールに血液型が載っている芸人${total.toLocaleString()}人を血液型別に集計。${types
    .map((t) => `${t.label}${t.members.length}人`)
    .join("、")}。コンビの血液型の組み合わせも掲載`,
  alternates: { canonical: HREF },
}

const Page: FC = () => (
  <div className="page">
    <Breadcrumbs
      items={[
        ["トップ", "/"],
        ["血液型別", HREF],
      ]}
    />
    <h1 className="page-title">血液型別の芸人一覧</h1>
    <p className="lead">
      吉本興業の公式プロフィールに血液型が載っている芸人
      {total.toLocaleString()}
      人を、血液型ごとにまとめました。ほかの事務所の芸人は含みません。
    </p>
    {types.map((t, i) => (
      <section key={t.slug} style={{ display: "grid", gap: ".5rem" }}>
        {i === 1 && <InArticleAd />}
        <h2 style={{ fontSize: "1.15rem", marginTop: "1rem" }}>
          <Link href={bloodHref(t.slug)}>{t.label}の芸人</Link>{" "}
          <small className="pf-muted">
            {t.members.length}人（{t.percent}%）
          </small>
        </h2>
        <ul className="nd-chips">
          {t.members.slice(0, SHOWN).map((m) => (
            <li key={m.id}>
              <Link className="chip" href={nodeHref(m.id)}>
                {m.name}
                {m.group && <small>{m.group}</small>}
              </Link>
            </li>
          ))}
        </ul>
        <Link href={bloodHref(t.slug)} style={{ fontSize: ".85rem" }}>
          {t.label}の芸人{t.members.length}人をすべて見る →
        </Link>
      </section>
    ))}
    <section>
      <h2 style={{ fontSize: "1.15rem", margin: "1.5rem 0 .5rem" }}>
        コンビの血液型の組み合わせ
      </h2>
      <p>
        2人とも血液型が載っているコンビ{pairTotal}
        組では、{combinations[0].key}が{combinations[0].groups.length}
        組で最も多くなっています。
      </p>
      <ul>
        {combinations.map((c) => (
          <li key={c.key}>
            <b>{c.key}</b> {c.groups.length}組（
            {c.groups.slice(0, PAIRS_SHOWN).map((g, i) => (
              <span key={g.id}>
                {i > 0 && "、"}
                <Link href={nodeHref(g.id)}>{g.name}</Link>
              </span>
            ))}
            {c.groups.length > PAIRS_SHOWN && "ほか"}）
          </li>
        ))}
      </ul>
    </section>
  </div>
)

export default Page
