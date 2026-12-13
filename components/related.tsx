import Link from "next/link"
import { FC } from "react"
import { Photo } from "@/components/photo"
import { graphHref, nodeHref } from "@/lib/graph"
import type { RelatedCategory, SummaryItem } from "@/lib/connections"
import type { Faq, Recommendation, TimelineEntry } from "@/lib/related"

// 詳細ページ専用の読み物（年表・よくある質問）と、次に見る芸人への導線

export const Timeline: FC<{ entries: TimelineEntry[] }> = ({ entries }) => (
  <ol className="pf-timeline">
    {entries.map((e, i) => (
      <li key={`${e.date}-${e.text}-${i}`}>
        {/* 同じ年が続くときは年を繰り返さない */}
        <span className="num pf-year">
          {entries[i - 1]?.year === e.year ? "" : e.year}
        </span>
        <span>{e.text}</span>
      </li>
    ))}
  </ol>
)

export const FaqList: FC<{ faqs: Faq[] }> = ({ faqs }) => (
  <>
    <dl className="pf-faq">
      {faqs.map((f) => (
        <div key={f.q}>
          <dt>Q. {f.q}</dt>
          <dd>A. {f.a}</dd>
        </div>
      ))}
    </dl>
    <p className="pf-muted pf-small">
      回答は当サイトの登録データから自動で作成しています。
    </p>
  </>
)

// おすすめの芸人カード。名前は通常のリンクで、推薦理由を添える。
// source / rel があればクリックを GA4 の related_person_click として送る（components/track-clicks.tsx）
export const Cards: FC<{
  items: Recommendation[]
  size?: number
  source?: string
  rel?: string
}> = ({ items, size = 64, source, rel }) => (
  <ul className="pf-cast">
    {items.map((r) => (
      <li key={r.id}>
        <Photo src={r.photo} size={size} />
        <span className="pf-cast-body">
          <span className="pf-muted pf-small">
            {r.id.startsWith("g:") ? "コンビ・グループ" : "芸人"}
          </span>
          <Link
            href={nodeHref(r.id)}
            style={{ fontWeight: "bold" }}
            {...(source &&
              rel && {
                "data-ev": "related_person_click",
                "data-source-person-id": source,
                "data-target-person-id": r.id,
                "data-relationship-type": rel,
              })}
          >
            {r.name}
          </Link>
          <span className="pf-muted pf-small">{r.reason}</span>
        </span>
      </li>
    ))}
  </ul>
)

// 「この芸人のつながり」。各項目は該当する節・一覧ページへのリンク
export const ConnectionSummary: FC<{
  nodeId: string
  name: string
  items: SummaryItem[]
}> = ({ nodeId, name, items }) => (
  <>
    {items.length > 0 && (
      <ul className="nd-chips">
        {items.map((x) => (
          <li key={`${x.type}-${x.value}`}>
            <Link
              className="chip"
              href={x.href}
              data-ev="relationship_summary_click"
              data-person-id={nodeId}
              data-relationship-type={x.type}
            >
              <span style={{ fontWeight: "normal" }}>{x.label}</span>
              {typeof x.value === "number" ? (
                <span>
                  <span className="num" style={{ fontSize: "1.1rem" }}>
                    {x.value}
                  </span>
                  {x.unit}
                </span>
              ) : (
                x.value
              )}
              {x.note && <small className="pf-muted">（{x.note}）</small>}
            </Link>
          </li>
        ))}
      </ul>
    )}
    <p className="pf-small" style={{ marginTop: ".5rem" }}>
      {/* /graph/?focus=… は /graph/ を canonical とする同じページなので nofollow */}
      <Link
        href={graphHref(nodeId)}
        rel="nofollow"
        className="chip"
        data-ev="graph_open"
        data-source-person-id={nodeId}
      >
        {name}を中心とした相関図を見る →
      </Link>
    </p>
  </>
)

// 「この芸人と関係のある芸人」。関係の種類ごとの枠（情報のない枠は作らない）
export const RelatedPeople: FC<{
  nodeId: string
  categories: RelatedCategory[]
}> = ({ nodeId, categories }) =>
  categories.map((c) => (
    <section key={c.type}>
      <h4 className="pf-kind">{c.title}</h4>
      <Cards items={c.items} size={48} source={nodeId} rel={c.type} />
      {c.more && (
        <p className="nd-more">
          <Link href={c.more.href}>{c.more.label} →</Link>
        </p>
      )}
    </section>
  ))

export const NextReads: FC<{
  nodeId: string
  name: string
  near: Recommendation[]
  prelim: Recommendation[]
  live: Recommendation[]
  venues: { slug: string; name: string; count: number }[]
  agency: Recommendation[]
  agencyId: string | null
  agencyName: string | null
  year: Recommendation[]
  startYear: number | null
  group: boolean
  dokiHref: string | null
  age: Recommendation[]
  birthYear: number | null
  ageHref?: string | null
}> = ({
  nodeId,
  name,
  near,
  prelim,
  live,
  venues,
  agency,
  agencyId,
  agencyName,
  year,
  startYear,
  group,
  dokiHref,
  age,
  birthYear,
  ageHref,
}) =>
  (near.length > 0 ||
    prelim.length > 0 ||
    live.length > 0 ||
    agency.length > 0 ||
    year.length > 0 ||
    age.length > 0) && (
    <aside aria-label="次に見る" className="nd-next">
      <h2 className="nd-next-title">{name}を見た人におすすめ</h2>
      {near.length > 0 && (
        <section>
          <h3 className="pf-section">関係の近い芸人</h3>
          <Cards items={near} source={nodeId} rel="near" />
        </section>
      )}
      {prelim.length > 0 && (
        <section>
          <h3 className="pf-section">M-1予選で同じ組だった芸人</h3>
          <Cards items={prelim} source={nodeId} rel="prelim" />
        </section>
      )}
      {live.length > 0 && (
        <section>
          <h3 className="pf-section">同じライブに出る芸人</h3>
          <Cards items={live} source={nodeId} rel="live" />
        </section>
      )}
      {venues.length > 0 && (
        <section>
          <h3 className="pf-section">よく出演する劇場</h3>
          <ul className="nd-chips">
            {venues.map((v) => (
              <li key={v.slug}>
                <Link className="chip" href={`/venues/${v.slug}/`}>
                  {v.name}
                  <small>{v.count}公演</small>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {agency.length > 0 && (
        <section>
          <h3 className="pf-section">同じ事務所の芸人</h3>
          <Cards items={agency} source={nodeId} rel="agency" />
          {agencyId && (
            <p className="nd-more">
              <Link href={`/agencies/${agencyId}/`}>
                {agencyName}所属の芸人をすべて見る →
              </Link>
            </p>
          )}
        </section>
      )}
      {year.length > 0 && startYear && (
        <section>
          <h3 className="pf-section">
            {startYear}年{group ? "結成のコンビ・グループ" : "デビューの芸人"}
          </h3>
          <Cards items={year} source={nodeId} rel="debut_doki" />
          {dokiHref && (
            <p className="nd-more">
              <Link href={dokiHref}>同期の芸人をすべて見る →</Link>
            </p>
          )}
        </section>
      )}
      {age.length > 0 && birthYear && (
        <section>
          <h3 className="pf-section">同い年（{birthYear}年生まれ）の芸人</h3>
          <Cards items={age} source={nodeId} rel="age" />
          {ageHref && (
            <p className="nd-more">
              <Link href={ageHref}>
                {birthYear}年生まれの芸人をすべて見る →
              </Link>
            </p>
          )}
        </section>
      )}
      <p className="nd-more">
        <Link href="/list/">芸人・コンビ一覧</Link>
        {" ・ "}
        <Link href="/races/">賞レース歴代決勝</Link>
        {" ・ "}
        <Link href="/agencies/">事務所一覧</Link>
        {" ・ "}
        <Link href="/venues/">劇場一覧</Link>
      </p>
    </aside>
  )
