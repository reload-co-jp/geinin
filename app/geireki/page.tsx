import Link from "next/link"
import { FC } from "react"
import { ESTIMATED_NOTE } from "@/app/doki/shared"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { InArticleAd } from "@/components/in-article-ad"
import { nodeHref } from "@/lib/graph"
import { bands, HREF, MAX_YEAR, thisYear, total } from "./model"

const SHOWN = 8
const TITLE = `芸歴別の芸人一覧｜芸歴10年目・20年目・30年目の早見表（${thisYear}年）`

export const metadata = {
  title: TITLE,
  description: `お笑い芸人${total.toLocaleString()}人を${thisYear}年時点の芸歴ごとにまとめた早見表。芸歴1年目から大ベテランまで、デビュー年と主な芸人、同期の一覧を掲載`,
  alternates: { canonical: HREF },
}

const css = `
.gk { width: 100%; border-collapse: collapse; font-size: .9rem; }
.gk th, .gk td { padding: .5rem .35rem; border-bottom: 1px solid var(--line); text-align: left; vertical-align: top; }
.gk th { white-space: nowrap; }
.gk td small { color: var(--muted); display: block; }
.gk-page section { scroll-margin-top: 7rem; }
`

const Page: FC = () => (
  <div className="page gk-page">
    <style>{css}</style>
    <Breadcrumbs
      items={[
        ["トップ", "/"],
        ["同期", "/doki/"],
        ["芸歴別", HREF],
      ]}
    />
    <h1 className="page-title">芸歴別の芸人一覧（{thisYear}年）</h1>
    <p className="lead">
      デビューした年を1年目として、{thisYear}
      年の芸歴ごとに主な芸人をまとめました。芸歴を押すと、その年にデビューした同期の一覧を見られます。
    </p>
    <ul className="nd-chips">
      {bands.map((b) => (
        <li key={b.from}>
          <a className="chip" href={`#y${b.from}`}>
            {b.from}〜{b.to}年目
          </a>
        </li>
      ))}
    </ul>
    {bands.map((b, i) => (
      <section key={b.from} id={`y${b.from}`}>
        {i === 1 && <InArticleAd />}
        <h2 style={{ fontSize: "1.15rem", margin: "1.5rem 0 .5rem" }}>
          芸歴{b.from}〜{b.to}年目の芸人
        </h2>
        <table className="gk">
          <thead>
            <tr>
              <th>芸歴</th>
              <th>主な芸人</th>
            </tr>
          </thead>
          <tbody>
            {b.rows.map((c) => (
              <tr key={c.debut}>
                <th scope="row">
                  <Link href={`/doki/${c.debut}/`}>{c.year}年目</Link>
                </th>
                <td>
                  {c.people.slice(0, SHOWN).map((p, j) => (
                    <span key={p.id}>
                      {j > 0 && "、"}
                      <Link href={nodeHref(p.id)} prefetch={false}>
                        {p.label}
                      </Link>
                    </span>
                  ))}
                  {c.people.length > SHOWN && "ほか"}
                  <small>
                    {c.debut}年デビュー・{c.people.length.toLocaleString()}人
                  </small>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    ))}
    <section>
      <h2 style={{ fontSize: "1.15rem", margin: "1.5rem 0 .5rem" }}>
        芸歴の数え方
      </h2>
      <p className="pf-small">
        {ESTIMATED_NOTE}
        芸歴の数え方は事務所や本人によって異なり、公表されている芸歴と1年ほどずれることがあります。M-1グランプリに出場したアマチュアの人も含みます。活動休止や解散の期間は差し引いていません。芸歴
        {MAX_YEAR}年目までを載せています。
      </p>
    </section>
  </div>
)

export default Page
