import Link from "next/link"
import { FC } from "react"
import { COMPETITIONS, SEMI_PERIODS, type Ranking } from "@/app/ranking/shared"
import { AdSplit } from "@/components/ad-split"
import { Photo } from "@/components/photo"

export const css = `
.rk { list-style: none; padding: 0; margin: .75rem 0; display: grid; gap: .25rem; }
.rk li { display: grid; grid-template-columns: 2.5rem auto 1fr auto; gap: .5rem; align-items: center; padding: .35rem .25rem; border-bottom: 1px solid var(--line); }
.rk .rk-n { text-align: right; font-weight: bold; }
.rk .rk-body { min-width: 0; overflow-wrap: anywhere; }
.rk .rk-body small { display: block; color: var(--muted); font-size: .75rem; }
.rk .rk-v { white-space: nowrap; }
`

// 順位表。同順位は同じ数字で出す
export const RankTable: FC<{
  ranking: Pick<Ranking, "rows" | "unit" | "href">
  limit: number
}> = ({ ranking, limit }) => (
  <AdSplit items={ranking.rows.slice(0, limit)} size={50}>
    {(part) => (
      <ol className="rk">
        {part.map((r) => {
          const href = ranking.href(r)
          return (
            <li key={r.id}>
              <span className="num rk-n">{r.rank}</span>
              <Photo src={r.photo} size={40} />
              <span className="rk-body">
                {href ? (
                  <Link href={href} style={{ fontWeight: "bold" }}>
                    {r.name}
                  </Link>
                ) : (
                  <b>{r.name}</b>
                )}
                <small>{r.detail}</small>
              </span>
              <span className="rk-v">
                <b className="num">{r.value}</b>
                {ranking.unit}
              </span>
            </li>
          )
        })}
      </ol>
    )}
  </AdSplit>
)

const TIE =
  "同じ値は同順位とし、次の順位は同順位の数だけ繰り下げます（1位・2位・2位・4位）。同順位の中は名前順です。"

// 準決勝のランキングの集計条件
export const SemiConditions = () => (
  <details className="pf-small" style={{ margin: ".5rem 0" }}>
    <summary>集計の条件</summary>
    <ul>
      <li>
        対象は、準決勝の進出者を開催の全年分そろえている3大会です（
        {SEMI_PERIODS.map((c, i) => (
          <span key={c.slug}>
            {i > 0 && "、"}
            <Link href={`/races/${c.slug}/`}>{c.name}</Link> {c.from}〜{c.to}年
          </span>
        ))}
        ）。M-1グランプリの2011〜2014年とR-1グランプリの2003年は開催がありません。
      </li>
      <li>
        準決勝を欠場・辞退した組と繰り上げで出場した組の扱いは、出典の進出者一覧に従います。
      </li>
      <li>
        出典はM-1グランプリの2015年以降が公式サイト、それ以外はお笑いナタリーの大会ページです。キングオブコントとR-1グランプリは、名簿が公開されている年を公式サイトとも照合しています。
      </li>
      <li>
        名前は現在の芸名・コンビ名で載せています。リンクのない名前は、当サイトに個別ページがない出場者です。
      </li>
      <li>{TIE}</li>
    </ul>
  </details>
)

// 決勝のランキングの集計条件
export const Conditions = () => (
  <details className="pf-small" style={{ margin: ".5rem 0" }}>
    <summary>集計の条件</summary>
    <ul>
      <li>
        対象は当サイトに登録されている賞レースの決勝結果です（
        {COMPETITIONS.map((c, i) => (
          <span key={c.slug}>
            {i > 0 && "、"}
            <Link href={`/races/${c.slug}/`}>{c.name}</Link> {c.from}〜{c.to}年
          </span>
        ))}
        ）。決勝のランキングに、予選・準決勝の結果は含みません。
      </li>
      <li>{TIE}</li>
      <li>決勝結果の登録が増えると、次の更新で集計し直します。</li>
    </ul>
  </details>
)
