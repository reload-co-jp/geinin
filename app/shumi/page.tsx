import Link from "next/link"
import { FC } from "react"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { InArticleAd } from "@/components/in-article-ad"
import { CATEGORIES, HREF, topicHref, topics, total } from "./model"

const largest = topics.toSorted((a, b) => b.members.length - a.members.length)

export const metadata = {
  title: "芸人の趣味・特技別一覧｜野球・料理・麻雀などが好きな芸人",
  description: `吉本興業の公式プロフィールに趣味・特技が載っている芸人${total.toLocaleString()}人を、${largest
    .slice(0, 6)
    .map((t) => t.label)
    .join("、")}など${topics.length}種類に分けた一覧`,
  alternates: { canonical: HREF },
}

const Page: FC = () => (
  <div className="page">
    <Breadcrumbs
      items={[
        ["トップ", "/"],
        ["趣味・特技別", HREF],
      ]}
    />
    <h1 className="page-title">芸人の趣味・特技別一覧</h1>
    <p className="lead">
      吉本興業の公式プロフィールに趣味・特技が載っている芸人
      {total.toLocaleString()}人を、{topics.length}
      種類に分けました。ほかの事務所の芸人は含みません。
    </p>
    {CATEGORIES.map((c, i) => (
      <section key={c}>
        {i === 2 && <InArticleAd />}
        <h2 style={{ fontSize: "1.15rem", margin: "1rem 0 .5rem" }}>{c}</h2>
        <ul style={{ listStyle: "none", padding: 0 }}>
          {topics
            .filter((t) => t.category === c)
            .map((t) => (
              <li
                key={t.slug}
                style={{
                  padding: ".6rem .25rem",
                  borderBottom: "1px solid var(--line)",
                }}
              >
                <Link href={topicHref(t.slug)} style={{ fontWeight: "bold" }}>
                  {t.label}
                </Link>{" "}
                {t.members.length}人
                <span
                  className="pf-muted pf-small"
                  style={{ display: "block" }}
                >
                  {t.members
                    .slice(0, 5)
                    .map((m) => m.name)
                    .join("、")}
                  {t.members.length > 5 && "ほか"}
                </span>
              </li>
            ))}
        </ul>
      </section>
    ))}
  </div>
)

export default Page
