import Link from "next/link"
import { FC, Fragment } from "react"
import {
  AGE_NOTE,
  ageOf,
  css,
  decades,
  Names,
  SHOWN,
  years,
} from "@/app/age/shared"
import { InArticleAd } from "@/components/in-article-ad"

export const metadata = {
  title: "年齢別芸人一覧（生まれ年・同い年の芸人）",
  description:
    "お笑い芸人を生まれ年・年齢ごとにまとめた一覧。10代から年代別に、同い年の芸人を賞レース成績や共演の多い順に掲載",
  alternates: { canonical: "/age/" },
}

const total = years.reduce((n, [, ps]) => n + ps.length, 0)

const Page: FC = () => (
  <div className="page">
    <style>{css}</style>
    <h1 className="page-title">年齢別芸人一覧</h1>
    <p className="lead">
      生まれ年が同じ芸人を、賞レース成績や共演の多い順に並べています（
      {total.toLocaleString()}人）。{AGE_NOTE}
      デビュー年ごとの一覧は<Link href="/doki/">同期芸人一覧</Link>
      をご覧ください。
    </p>
    <nav
      aria-label="年代"
      style={{ display: "flex", flexWrap: "wrap", gap: ".5rem" }}
    >
      {decades.map(([d]) => (
        <Link key={d} className="chip" href={`#age${d}`}>
          {d}代
        </Link>
      ))}
    </nav>
    <InArticleAd />
    {decades.map(([d, ys], i) => (
      <Fragment key={d}>
        {i > 1 && i % 2 === 0 && <InArticleAd />}
        <section id={`age${d}`} style={{ marginTop: "1.5rem" }}>
          <h2 style={{ fontSize: "1rem" }}>
            {d}代
            <span style={{ color: "var(--muted)", fontWeight: "normal" }}>
              {" "}
              {ys.reduce((n, [, ps]) => n + ps.length, 0).toLocaleString()}人
            </span>
          </h2>
          {ys.map(([year, ps]) => (
            <section
              key={year}
              style={{
                background: "var(--surface)",
                borderBottom: "1px solid var(--line)",
                padding: ".5rem",
                fontSize: ".875rem",
                display: "grid",
                gap: ".25rem",
              }}
            >
              <h3 style={{ fontSize: "inherit" }}>
                <Link href={`/age/${year}/`}>
                  {year}年生まれ（{ageOf(year)}歳）
                </Link>
                <span style={{ color: "var(--muted)", fontWeight: "normal" }}>
                  {" "}
                  {ps.length.toLocaleString()}人
                </span>
              </h3>
              <Names ps={ps.slice(0, SHOWN)} />
              {ps.length > SHOWN && (
                <Link href={`/age/${year}/`} style={{ fontSize: ".8rem" }}>
                  ほか{(ps.length - SHOWN).toLocaleString()}人を見る →
                </Link>
              )}
            </section>
          ))}
        </section>
      </Fragment>
    ))}
  </div>
)

export default Page
