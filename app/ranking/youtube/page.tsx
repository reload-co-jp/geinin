import Link from "next/link"
import { FC } from "react"
import { entityHref, rankings, type RankRow } from "@/app/ranking/shared"
import { css } from "@/app/ranking/table"
import { AdSplit } from "@/components/ad-split"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { InArticleAd } from "@/components/in-article-ad"
import { JsonLd } from "@/components/json-ld"
import { Photo } from "@/components/photo"
import {
  all,
  byAgency,
  byUrl,
  channels,
  fetchedAt,
  groups,
  HREF,
  man,
  millions,
  solo,
  TITLE,
} from "./model"

const [year, month, day] = fetchedAt.split("-").map(Number)
const asOf = `${year}年${month}月${day}日`

export const metadata = {
  title: `${TITLE}【${year}年${month}月】個人・コンビ別、事務所別`,
  description: `お笑い芸人のYouTubeチャンネル登録者数ランキング（${asOf}時点）。1位は${channels[0].title}の${man(channels[0].subscribers)}万人。100万人超えは${millions.length}チャンネル。10万人以上の${all.length}チャンネルと、個人・コンビ別、事務所別の順位を掲載`,
  alternates: { canonical: HREF },
}

const localCss = `
.yt h2 { font-size: 1.15rem; margin: 1.75rem 0 .5rem; }
.yt section { scroll-margin-top: 7rem; }
.yt-ag { width: 100%; border-collapse: collapse; font-size: .9rem; }
.yt-ag th, .yt-ag td { padding: .4rem .35rem; border-bottom: 1px solid var(--line); text-align: left; overflow-wrap: anywhere; }
`

const Rows: FC<{ rows: RankRow[] }> = ({ rows }) => (
  <AdSplit items={rows} size={60}>
    {(part) => (
      <ol className="rk">
        {part.map((r) => {
          const c = byUrl.get(r.id)!
          return (
            <li key={r.id}>
              <span className="num rk-n">{r.rank}</span>
              <Photo src={r.photo} size={40} />
              <span className="rk-body">
                <a
                  href={c.url}
                  target="_blank"
                  rel="noreferrer"
                  style={{ fontWeight: "bold" }}
                >
                  {c.title}
                </a>
                <small>
                  {c.owners.length
                    ? c.owners.slice(0, 3).map((id, i) => (
                        <span key={id}>
                          {i > 0 && "・"}
                          <Link href={entityHref({ id })!}>
                            {c.name.split("・").length === c.owners.length
                              ? c.name.split("・")[i]
                              : c.name}
                          </Link>
                        </span>
                      ))
                    : c.name}
                  {c.agency && ` / ${c.agency}`}
                </small>
              </span>
              <span className="rk-v">
                <b className="num">{r.value}</b>万人
              </span>
            </li>
          )
        })}
      </ol>
    )}
  </AdSplit>
)

const Page: FC = () => (
  <div className="page yt">
    <style>{css + localCss}</style>
    <Breadcrumbs
      items={[
        ["トップ", "/"],
        ["ランキング", "/ranking/"],
        ["YouTube登録者数", HREF],
      ]}
    />
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "ItemList",
        name: TITLE,
        itemListOrder: "https://schema.org/ItemListOrderDescending",
        numberOfItems: all.length,
        itemListElement: all.map((r, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: r.name,
          url: r.id,
        })),
      }}
    />
    <h1 className="page-title">{TITLE}</h1>
    <p className="lead">
      芸人のYouTubeチャンネルを、登録者数の多い順に並べました（{asOf}
      時点）。登録者100万人以上は{millions.length}チャンネル、10万人以上は
      {all.length}チャンネルです。
    </p>
    <ul className="nd-chips">
      {[
        ["all", "総合"],
        ["solo", "個人"],
        ["groups", "コンビ・グループ"],
        ["agency", "事務所別"],
      ].map(([id, label]) => (
        <li key={id}>
          <a className="chip" href={`#${id}`}>
            {label}
          </a>
        </li>
      ))}
    </ul>
    <section id="all">
      <h2>総合ランキング（登録者10万人以上）</h2>
      <Rows rows={all.slice(0, 20)} />
      <InArticleAd />
      <Rows rows={all.slice(20)} />
    </section>
    <section id="solo">
      <h2>個人チャンネルの登録者数ランキング</h2>
      <p>ピン芸人と、コンビのメンバーが1人で開いているチャンネルです。</p>
      <Rows rows={solo} />
    </section>
    <section id="groups">
      <h2>コンビ・グループの登録者数ランキング</h2>
      <Rows rows={groups} />
    </section>
    <section id="agency">
      <h2>事務所別 登録者10万人以上のチャンネル数</h2>
      <table className="yt-ag">
        <thead>
          <tr>
            <th>事務所</th>
            <th>数</th>
            <th>最多のチャンネル</th>
          </tr>
        </thead>
        <tbody>
          {byAgency.map((a) => (
            <tr key={a.agency}>
              <td>{a.agency}</td>
              <td className="num">{a.count}</td>
              <td>
                {a.top.title}（{man(a.top.subscribers)}万人）
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
    <section>
      <h2>集計の条件</h2>
      <ul className="pf-small">
        <li>
          対象は、所属事務所の公式プロフィールに載っているチャンネルと、当サイトが個別に確認した登録者数の多い芸人のチャンネルです。すべての芸人のチャンネルを網羅したものではありません。
        </li>
        <li>
          事務所の公式チャンネル、出演番組や企業のチャンネル、切り抜きチャンネルは除いています。
        </li>
        <li>
          登録者数はYouTubeに表示される概数です。同じ値は同順位とし、次の順位は同順位の数だけ繰り下げます。
        </li>
        <li>事務所は現在の所属です。</li>
      </ul>
    </section>
    <section>
      <h2>ほかのランキング</h2>
      <ul className="nd-chips">
        {rankings.map((r) => (
          <li key={r.slug}>
            <Link className="chip" href={`/ranking/${r.slug}/`}>
              {r.title}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  </div>
)

export default Page
