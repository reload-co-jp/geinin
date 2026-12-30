import { FC } from "react"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { InArticleAd } from "@/components/in-article-ad"
import { TOKUSHU_HREF } from "@/lib/nav"
import { cardCss, FeatureCard } from "./cards"
import { catalog, CATEGORIES } from "./catalog"

const TITLE = "お笑い芸人の特集記事一覧"
const DESCRIPTION = `芸人データベースの特集記事${catalog.length}本の一覧。M-1グランプリなど賞レースの結果と記録、コンビの解散・脱退・改名・ユニット、芸人の曲・映画・ドラマ・YouTube・事業、歌や演技がうまい芸人、身長ランキングをテーマ別にまとめています。`

export const metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: TOKUSHU_HREF },
}

const Page: FC = () => (
  <div className="page">
    {/* 節の見出しと重なるので、カードの分類名は出さない */}
    <style>{`${cardCss}.fc-cat { display: none; }`}</style>
    <Breadcrumbs
      items={[
        ["トップ", "/"],
        ["特集", TOKUSHU_HREF],
      ]}
    />
    <h1 className="page-title">特集記事</h1>
    <p className="lead">
      賞レースの記録、コンビの解散と再出発、舞台の外での仕事、歌や演技の実力、身長などのプロフィール。登録データと報道をもとにまとめた
      {catalog.length}本。
    </p>
    {CATEGORIES.map((c, i) => (
      <section key={c} style={{ display: "grid", gap: ".8rem" }}>
        {i === 1 && <InArticleAd />}
        <h2 style={{ fontSize: "1.3rem", marginTop: "1rem" }}>{c}</h2>
        <ul className="fc-grid">
          {catalog
            .filter((x) => x.category === c)
            .map((x) => (
              <li key={x.href}>
                <FeatureCard item={x} />
              </li>
            ))}
        </ul>
      </section>
    ))}
  </div>
)

export default Page
