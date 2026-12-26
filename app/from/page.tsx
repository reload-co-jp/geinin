import Link from "next/link"
import { FC, Fragment } from "react"
import {
  css,
  FROM_NOTE,
  fromHref,
  Names,
  prefectures,
  regions,
  SHOWN,
} from "@/app/from/shared"
import { InArticleAd } from "@/components/in-article-ad"

export const metadata = {
  title: "出身地別芸人一覧（都道府県別・同郷の芸人）",
  description:
    "お笑い芸人を出身地の都道府県ごとにまとめた一覧。北海道から沖縄まで、同郷の芸人を賞レース成績や共演の多い順に掲載",
  alternates: { canonical: "/from/" },
}

const total = prefectures.reduce((n, p) => n + p.people.length, 0)

const Page: FC = () => (
  <div className="page">
    <style>{css}</style>
    <h1 className="page-title">出身地別芸人一覧</h1>
    <p className="lead">
      出身地の都道府県が同じ芸人を、賞レース成績や共演の多い順に並べています（
      {total.toLocaleString()}人）。{FROM_NOTE}
    </p>
    <nav
      aria-label="都道府県"
      style={{ display: "grid", gap: ".5rem", fontSize: ".875rem" }}
    >
      {regions.map(([region, ps]) => (
        <div
          key={region}
          style={{ display: "flex", flexWrap: "wrap", gap: ".5rem" }}
        >
          <span style={{ color: "var(--muted)", minWidth: "6em" }}>
            {region}
          </span>
          {ps.map((p) => (
            <Link key={p.slug} className="chip" href={`#${p.slug}`}>
              {p.name}
            </Link>
          ))}
        </div>
      ))}
    </nav>
    <InArticleAd />
    {regions.map(([region, ps], i) => (
      <Fragment key={region}>
        {i > 1 && i % 2 === 0 && <InArticleAd />}
        <section style={{ marginTop: "1.5rem" }}>
          <h2 style={{ fontSize: "1rem" }}>
            {region}
            <span style={{ color: "var(--muted)", fontWeight: "normal" }}>
              {" "}
              {ps.reduce((n, p) => n + p.people.length, 0).toLocaleString()}人
            </span>
          </h2>
          {ps.map((p) => (
            <section
              key={p.slug}
              id={p.slug}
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
                <Link href={fromHref(p.slug)}>{p.name}出身の芸人</Link>
                <span style={{ color: "var(--muted)", fontWeight: "normal" }}>
                  {" "}
                  {p.people.length.toLocaleString()}人
                </span>
              </h3>
              <Names ps={p.people.slice(0, SHOWN)} />
              {p.people.length > SHOWN && (
                <Link href={fromHref(p.slug)} style={{ fontSize: ".8rem" }}>
                  ほか{(p.people.length - SHOWN).toLocaleString()}人を見る →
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
