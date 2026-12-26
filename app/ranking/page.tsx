import Link from "next/link"
import { FC } from "react"
import { COMPETITIONS, PERIOD, rankings } from "@/app/ranking/shared"
import { Conditions, css, RankTable, SemiConditions } from "@/app/ranking/table"
import { YoutubeRankingLink } from "@/app/ranking/youtube/link"
import { AgeGapLink } from "@/app/tokushu/age-gap/link"
import { HeightLink } from "@/app/tokushu/height/link"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { InArticleAd } from "@/components/in-article-ad"

export const metadata = {
  title: `賞レースのランキング｜決勝・準決勝進出回数、優勝回数（${PERIOD.from}〜${PERIOD.to}年）`,
  description: `M-1グランプリ・キングオブコント・R-1グランプリなど${COMPETITIONS.length}大会の決勝結果から集計した、決勝進出回数・優勝回数・芸人別・事務所別のランキングと、M-1・キングオブコント・R-1の準決勝進出回数ランキング。`,
  alternates: { canonical: "/ranking/" },
}

const SHOWN = 10

const Page: FC = () => (
  <div className="page">
    <style>{css}</style>
    <Breadcrumbs
      items={[
        ["トップ", "/"],
        ["ランキング", "/ranking/"],
      ]}
    />
    <h1 className="page-title">賞レースのランキング</h1>
    <p className="lead">
      賞レースの決勝結果と準決勝進出者（{PERIOD.from}〜{PERIOD.to}
      年）から集計したランキングです。
    </p>
    <ul className="nd-chips">
      {rankings.map((r) => (
        <li key={r.slug}>
          <a className="chip" href={`#${r.slug}`}>
            {r.title}
          </a>
        </li>
      ))}
    </ul>
    <YoutubeRankingLink />
    <InArticleAd />
    {rankings.map((r, i) => (
      <section key={r.slug} id={r.slug} style={{ marginTop: "1.5rem" }}>
        {i > 0 && i % 3 === 0 && <InArticleAd />}
        <h2 style={{ fontSize: "1rem" }}>
          <Link href={`/ranking/${r.slug}/`}>{r.title}</Link>
        </h2>
        <p className="pf-muted pf-small">{r.lead}</p>
        {/* 集計条件は決勝・準決勝それぞれの最初のランキングに1回だけ出す */}
        {r.basis !== rankings[i - 1]?.basis &&
          (r.basis === "finals" ? <Conditions /> : <SemiConditions />)}
        <RankTable ranking={r} limit={SHOWN} />
        <Link href={`/ranking/${r.slug}/`} style={{ fontSize: ".85rem" }}>
          {r.title}をすべて見る →
        </Link>
      </section>
    ))}
    <HeightLink />
    <AgeGapLink />
  </div>
)

export default Page
