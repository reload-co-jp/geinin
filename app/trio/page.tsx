import Link from "next/link"
import { FC } from "react"
import { AdSplit } from "@/components/ad-split"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { InArticleAd } from "@/components/in-article-ad"
import { JsonLd } from "@/components/json-ld"
import { Photo } from "@/components/photo"
import { nodeHref } from "@/lib/graph"
import {
  byAgency,
  byYear,
  finalists,
  HREF,
  nowPairs,
  trios,
  winners,
  type Trio,
} from "./model"

const TITLE = `トリオ芸人一覧｜お笑い3人組${trios.length}組を事務所・結成年別に紹介`

export const metadata = {
  title: TITLE,
  description: `活動中のお笑いトリオ（3人組芸人）${trios.length}組の一覧。${finalists
    .slice(0, 6)
    .map((t) => t.name)
    .join(
      "・"
    )}など賞レースの決勝に進んだ${finalists.length}組の成績と、メンバー・所属事務所・結成年を掲載`,
  alternates: { canonical: HREF },
}

const css = `
.trio { list-style: none; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(17rem, 1fr)); gap: .7rem 1rem; }
.trio li { display: flex; gap: .6rem; align-items: start; }
.trio li > span { min-width: 0; overflow-wrap: anywhere; }
.trio small { display: block; color: var(--muted); font-size: .78rem; line-height: 1.55; }
.trio-page h2 { font-size: 1.2rem; margin: 1.75rem 0 .5rem; }
.trio-page h3 { font-size: 1rem; margin: 1.25rem 0 .5rem; }
.trio-page section { scroll-margin-top: 7rem; }
`

const Item: FC<{ trio: Trio; agency?: boolean }> = ({ trio: t, agency }) => (
  <li>
    <Photo src={t.photo} size={48} />
    <span>
      <b>
        <Link href={nodeHref(t.id)}>{t.name}</Link>
      </b>
      <small>{t.members.join("・")}</small>
      <small>
        {[agency && t.agency, t.formed && `${t.formed}年結成`]
          .filter(Boolean)
          .join(" / ")}
      </small>
      {t.record && <small>{t.record}</small>}
    </span>
  </li>
)

const Page: FC = () => (
  <div className="page trio-page">
    <style>{css}</style>
    <Breadcrumbs
      items={[
        ["トップ", "/"],
        ["トリオ芸人", HREF],
      ]}
    />
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "ItemList",
        name: "トリオ芸人一覧",
        numberOfItems: trios.length,
        itemListElement: trios.map((t, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: t.name,
          url: `https://geinin.reload.co.jp${nodeHref(t.id)}`,
        })),
      }}
    />
    <h1 className="page-title">
      トリオ芸人一覧
      <span style={{ color: "var(--muted)", fontWeight: "normal" }}>
        {" "}
        {trios.length}組
      </span>
    </h1>
    <p className="lead">
      3人で活動しているお笑いトリオの一覧です。賞レースの決勝に進んだのは
      {finalists.length}組、優勝経験があるのは
      {winners.map((t) => t.name).join("、")}の{winners.length}組です。
    </p>
    <ul className="nd-chips">
      {[
        ["finalists", "決勝に進んだトリオ"],
        ["agency", "事務所別"],
        ["year", "結成年別"],
      ].map(([id, label]) => (
        <li key={id}>
          <a className="chip" href={`#${id}`}>
            {label}
          </a>
        </li>
      ))}
    </ul>

    <section id="finalists">
      <h2>賞レースの決勝に進んだトリオ</h2>
      <p>優勝回数、決勝に進んだ回数の多い順です。</p>
      <ul className="trio">
        {finalists.map((t) => (
          <Item key={t.id} trio={t} agency />
        ))}
      </ul>
    </section>

    <InArticleAd />

    <section id="agency">
      <h2>事務所別のトリオ芸人</h2>
      <p>
        賞レースの成績は、決勝に進んだ組は決勝の結果、それ以外は一番先まで進んだ回戦を載せています。
      </p>
      {byAgency.map((a) => (
        <div key={a.agency}>
          <h3>
            {a.id ? (
              <Link href={`/agencies/${a.id}/`}>{a.agency}</Link>
            ) : (
              a.agency
            )}{" "}
            <small className="pf-muted">{a.trios.length}組</small>
          </h3>
          <AdSplit items={a.trios} size={50}>
            {(part) => (
              <ul className="trio">
                {part.map((t) => (
                  <Item key={t.id} trio={t} />
                ))}
              </ul>
            )}
          </AdSplit>
        </div>
      ))}
    </section>

    <InArticleAd />

    <section id="year">
      <h2>結成年別のトリオ芸人</h2>
      <ul>
        {byYear.map(([y, ts]) => (
          <li key={y}>
            <b>{y}年</b>{" "}
            {ts.map((t, i) => (
              <span key={t.id}>
                {i > 0 && "、"}
                <Link href={nodeHref(t.id)} prefetch={false}>
                  {t.name}
                </Link>
              </span>
            ))}
          </li>
        ))}
      </ul>
    </section>

    {nowPairs.length > 0 && (
      <section>
        <h2>3人組から2人組になった組</h2>
        <p>
          トリオとして活動していて、メンバーの脱退で2人になった組です。
          <Link href="/tokushu/dattai/">脱退した芸人のまとめ</Link>
          もあります。
        </p>
        <ul>
          {nowPairs.map((g) => (
            <li key={g.id}>
              <Link href={nodeHref(g.id)}>{g.name}</Link>（
              {g.members.join("・")}）
            </li>
          ))}
        </ul>
      </section>
    )}

    <section>
      <h2>掲載の基準</h2>
      <p className="pf-small">
        当サイトに登録のある、現在のメンバーが3人の組を載せています。解散した組と、賞レースなどのために組んだ期間限定のユニットは含みません。所属と結成年は各事務所の公式プロフィールとM-1グランプリ公式サイトなどによります。
      </p>
    </section>
  </div>
)

export default Page
