import Link from "next/link"
import { FC } from "react"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { InArticleAd } from "@/components/in-article-ad"
import { GEI_HREF, geiHref } from "@/lib/gei-tags"
import { nodeHref } from "@/lib/graph"
import { geiPages, total } from "./model"

const SHOWN = 12

export const metadata = {
  title: "芸の種類別の芸人一覧｜漫才・コント・モノマネ・歌ネタなど",
  description: `お笑い芸人・コンビ${total.toLocaleString()}組を芸の種類別に掲載。${geiPages
    .slice(0, 8)
    .map((t) => `${t.label}${t.members.length.toLocaleString()}組`)
    .join("、")}など`,
  alternates: { canonical: GEI_HREF },
}

const Page: FC = () => (
  <div className="page">
    <Breadcrumbs
      items={[
        ["トップ", "/"],
        ["芸の種類別", GEI_HREF],
      ]}
    />
    <h1 className="page-title">芸の種類別の芸人一覧</h1>
    <p className="lead">
      漫才、コント、モノマネ、歌ネタなど、演じる芸の種類ごとに芸人とコンビをまとめました。1組が複数の種類に入ることもあります。賞レースの出場記録、公式プロフィール、Wikipediaの記載から種類が分かった
      {total.toLocaleString()}組（1人で活動する芸人を含む）が対象です。
    </p>
    <ul className="nd-chips">
      {geiPages.map((t) => (
        <li key={t.slug}>
          <Link className="chip" href={geiHref(t.slug)}>
            {t.label}
            <small>{t.members.length.toLocaleString()}組</small>
          </Link>
        </li>
      ))}
    </ul>
    {geiPages.map((t, i) => (
      <section key={t.slug} style={{ display: "grid", gap: ".5rem" }}>
        {i === 2 && <InArticleAd />}
        <h2 style={{ fontSize: "1.15rem", marginTop: "1rem" }}>
          <Link href={geiHref(t.slug)}>{t.label}</Link>{" "}
          <small className="pf-muted">
            {t.members.length.toLocaleString()}組
          </small>
        </h2>
        <p>{t.about}</p>
        <ul className="nd-chips">
          {t.members.slice(0, SHOWN).map((m) => (
            <li key={m.id}>
              <Link className="chip" href={nodeHref(m.id)}>
                {m.name}
              </Link>
            </li>
          ))}
        </ul>
        {t.members.length > SHOWN && (
          <Link href={geiHref(t.slug)} style={{ fontSize: ".85rem" }}>
            {t.label}の芸人{t.members.length.toLocaleString()}組をすべて見る →
          </Link>
        )}
      </section>
    ))}
  </div>
)

export default Page
