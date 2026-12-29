import Link from "next/link"
import { FC, Fragment, ReactNode } from "react"
import { LineSample } from "@/components/graph/legend"
import { InArticleAd } from "@/components/in-article-ad"
import { Photo } from "@/components/photo"
import { EDGE_KINDS, nodeHref, programId } from "@/lib/graph"
import { xUrl } from "@/lib/x"
import { FANY } from "@/lib/lives"
import { geiHref, geiTagBySlug } from "@/lib/gei-tags"
import type { PhotoCredit } from "@/lib/fallback-photos"
import { prelimHref } from "@/lib/m1"
import {
  EVIDENCE_LABEL,
  relationSummary,
  verifyState,
  type LinkInfo,
  type NodeInfo,
} from "@/lib/node-info"

// 詳細パネル（クライアント）と詳細ページ（サーバー）で共用する。データ取得はせず NodeInfo を描くだけ

const CONFIDENCE_LABEL = { high: "確度高", medium: "確度中", low: "確度低" }
const KIND_NAME: Record<string, string> = {
  p: "芸人",
  g: "コンビ・グループ",
  t: "同期（養成所の期）",
  x: "賞レースの決勝",
  v: "テレビ番組",
}
const KIND_TONE: Record<string, string | undefined> = {
  p: "red",
  g: undefined,
  t: "blue",
  x: "plain",
  v: "blue",
}
// 関係が多い期ノードでもパネルが延々と伸びないように
const LINK_LIMIT = 60

const Stat: FC<{
  label: string
  value: ReactNode
  unit?: string
  tone?: string
}> = ({ label, value, unit, tone = "var(--surface)" }) => (
  <div
    className="pf-stat"
    // 明るい塗りのときは濃い文字にする
    style={{
      background: tone,
      color: tone === "var(--pop)" ? "var(--ink)" : undefined,
    }}
  >
    <div className="pf-stat-label">{label}</div>
    <div>
      <span className="num">{value}</span>
      {unit && <span className="pf-stat-unit"> {unit}</span>}
    </div>
  </div>
)

// 芸歴・結成年数・賞レース成績を数字で大きく見せる
export const Stats: FC<{ info: NodeInfo }> = ({ info }) => {
  const { career, finals } = info
  const stats: ReactNode[] = []
  if (career) {
    stats.push(
      <Stat key="since" label={`${career.kind}年`} value={career.since} />
    )
    const end = career.until ?? new Date().getFullYear()
    stats.push(
      <Stat
        key="years"
        label={
          career.until
            ? "活動期間"
            : career.kind === "結成"
              ? "結成から"
              : "芸歴"
        }
        value={end - career.since}
        unit="年"
        tone="var(--pop)"
      />
    )
  }
  if (info.birth_date) {
    // 表示時点の年齢
    const now = new Date()
    const [y, m, d] = info.birth_date.split("-").map(Number)
    const age =
      now.getFullYear() -
      y -
      (now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d)
        ? 1
        : 0)
    stats.push(<Stat key="age" label="年齢" value={age} unit="歳" />)
  }
  if (finals) {
    stats.push(
      <Stat
        key="finals"
        label="賞レース決勝"
        value={finals.count}
        unit="回"
        tone="var(--blue-soft)"
      />
    )
    if (finals.best)
      stats.push(
        <Stat
          key="best"
          label="最高成績"
          value={finals.best === 1 ? "優勝" : finals.best}
          unit={finals.best === 1 ? undefined : "位"}
          tone="var(--accent-soft)"
        />
      )
  }
  const doki = info.links.filter((l) => l.label === "同期生").length
  if (info.id.startsWith("t:") && doki)
    stats.push(
      <Stat
        key="doki"
        label="登録されている同期"
        value={doki}
        unit="人"
        tone="var(--pop)"
      />
    )
  return stats.length > 0 && <div className="pf-stats">{stats}</div>
}

const Credit: FC<{ credit: PhotoCredit }> = ({ credit: c }) => (
  <p className="pf-muted pf-small">
    写真: {c.author && `${c.author} / `}
    <a href={c.page} rel="noopener noreferrer">
      {c.license ? "Wikimedia Commons" : "日本タレント名鑑"}
    </a>
    {c.license && " / "}
    {c.license_url ? (
      <a href={c.license_url} rel="license noopener noreferrer">
        {c.license}
      </a>
    ) : (
      c.license
    )}
    （縮小して掲載）
  </p>
)

export const Heading: FC<{ info: NodeInfo; level?: 1 | 2 }> = ({
  info,
  level = 2,
}) => {
  const H = `h${level}` as const
  return (
    <div className="pf-hero">
      {info.photo_url && (
        // 写真の縦横比は出典ごとにまちまちなので、枠を固定せず写真の比率に合わせる
        <img src={info.photo_url} alt={info.name} className="pf-photo" />
      )}
      <div>
        <p className="pf-row">
          <span className="sticker" data-tone={KIND_TONE[info.id[0]]}>
            {KIND_NAME[info.id[0]]}
          </span>
          {info.status && (
            <span className="sticker" data-tone="plain">
              {info.status}
            </span>
          )}
        </p>
        <p className="pf-muted pf-reading">{info.reading}</p>
        <H className="pf-name">{info.name}</H>
        {info.aliases.length > 0 && (
          <p className="pf-muted">別名: {info.aliases.join("、")}</p>
        )}
        {!!info.gei?.length && (
          <ul className="nd-chips pf-gei" aria-label="芸の種類">
            {info.gei.map((slug) => (
              <li key={slug}>
                <Link className="chip" href={geiHref(slug)} prefetch={false}>
                  {geiTagBySlug.get(slug)?.label}
                </Link>
              </li>
            ))}
          </ul>
        )}
        {info.photo_credit && <Credit credit={info.photo_credit} />}
      </div>
    </div>
  )
}

// hrefs: 項目名 → 関連ページ（養成所の期・同期など）。ページのある項目だけ渡す
export const Facts: FC<{ info: NodeInfo; hrefs?: Record<string, string> }> = ({
  info,
  hrefs = {},
}) =>
  info.facts.length > 0 && (
    <dl className="pf-facts">
      {info.facts.map(([term, value]) => (
        <div key={term}>
          <dt>{term}</dt>
          <dd>
            {term === "所属事務所" && info.agencyId ? (
              <Link href={`/agencies/${info.agencyId}/`}>{value}</Link>
            ) : hrefs[term] ? (
              <Link href={hrefs[term]}>{value}</Link>
            ) : (
              value
            )}
          </dd>
        </div>
      ))}
    </dl>
  )

const Badge: FC<{ children: ReactNode; tone?: "warn" | "ok" }> = ({
  children,
  tone,
}) => (
  <span className="pf-badge" data-tone={tone}>
    {children}
  </span>
)

// 関係の確認状態・確度・根拠。詳細ページとグラフの線の詳細で共用
export const RelBadges: FC<{ link: LinkInfo }> = ({ link: l }) => {
  if (l.kind === "tv") return <Badge tone="warn">Wikipedia記載・未照合</Badge>
  if (l.derived) return <Badge>登録データから導出</Badge>
  if (!l.rel)
    return (
      l.kind !== "member" &&
      l.kind !== "former_member" && (
        <Badge>{CONFIDENCE_LABEL[l.confidence]}</Badge>
      )
    )
  const state = verifyState(l.confidence, l.rel.last_verified_at)
  return (
    <>
      <Badge tone={state === "確認済み" ? "ok" : "warn"}>
        {state === "確認済み"
          ? `確認済み ${l.rel.last_verified_at}`
          : state === "推定"
            ? "推定（出典未照合）"
            : "未確認（出典未照合）"}
      </Badge>
      <Badge>{CONFIDENCE_LABEL[l.confidence]}</Badge>
      <Badge>根拠: {EVIDENCE_LABEL[l.rel.evidence_type]}</Badge>
    </>
  )
}

// 番組の出演者。写真つきのカードを出演状況ごとに並べる
const CAST_ORDER = ["出演中", "出演", "過去に出演"]
const Cast: FC<{
  links: LinkInfo[]
  renderOther: (l: LinkInfo) => ReactNode
}> = ({ links, renderOther }) =>
  Map.groupBy(links, (l) => l.label)
    .entries()
    .toArray()
    .toSorted(([a], [b]) => CAST_ORDER.indexOf(a) - CAST_ORDER.indexOf(b))
    .map(([label, ls]) => (
      <Fragment key={label}>
        <h4 className="pf-kind">
          {label}（{ls.length}組）
        </h4>
        <ul className="pf-cast">
          {ls.map((l) => (
            <li key={l.edgeId}>
              <Photo src={l.otherPhoto} size={64} />
              <span className="pf-cast-body">
                <span className="pf-muted pf-small">
                  {l.other.startsWith("g:") ? "コンビ・グループ" : "芸人"}
                </span>
                {renderOther(l)}
                {/* 局名だけの注記は説明文と重なるので時期を含むものだけ */}
                {l.period && /\d/.test(l.period) && (
                  <span className="pf-muted pf-small">{l.period}</span>
                )}
              </span>
            </li>
          ))}
        </ul>
      </Fragment>
    ))

// renderOther: 相手ノードの表示（パネルではボタン、詳細ページではリンク）
export const Links: FC<{
  info: NodeInfo
  renderOther: (l: LinkInfo) => ReactNode
}> = ({ info, renderOther }) => {
  if (!info.links.length)
    return <p className="pf-text">登録された関係はありません。</p>
  const order = Object.keys(EDGE_KINDS)
  const links = info.links
    .toSorted((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind))
    .slice(0, LINK_LIMIT)
  return (
    <>
      <ul className="pf-links">
        {links.map((l, i) => (
          <Fragment key={l.edgeId}>
            {links[i - 1]?.kind !== l.kind && (
              <li className="pf-kind">
                <LineSample kind={l.kind} />
                {EDGE_KINDS[l.kind].label}
              </li>
            )}
            <li className="pf-link">
              <div className="pf-row">
                <span className="pf-muted pf-rel-label">{l.label}</span>
                {l.otherPhoto && <Photo src={l.otherPhoto} size={28} />}
                {renderOther(l)}
              </div>
              <div className="pf-row pf-indent">
                <RelBadges link={l} />
                {l.period && (
                  <Badge>
                    {l.kind === "tv" ? l.period : `在籍 ${l.period}`}
                  </Badge>
                )}
                {l.rel && (l.rel.start_date || l.rel.end_date) && (
                  <Badge>{`${l.rel.start_date ?? "?"}〜${l.rel.end_date ?? ""}`}</Badge>
                )}
              </div>
              {l.rel && (
                <p className="pf-indent pf-small">{l.rel.description}</p>
              )}
            </li>
          </Fragment>
        ))}
      </ul>
      {info.links.length > LINK_LIMIT && (
        <p className="pf-muted pf-more">
          ほか {info.links.length - LINK_LIMIT}
          件。グラフで展開するとたどれます。
        </p>
      )}
    </>
  )
}

type Result = NodeInfo["results"][number]
// href: 決勝・M-1予選以外の記録のリンク先（詳細ページで開催ページの有無を見て渡す）
export const Results: FC<{
  info: NodeInfo
  href?: (r: Result) => string | null
}> = ({ info, href }) =>
  info.results.length > 0 && (
    <ol className="pf-timeline">
      {info.results.map((r) => (
        <li key={`${r.year}-${r.competition}-${r.stage}-${r.via}`}>
          <span className="num pf-year">{r.year}</span>
          <span>
            {r.raceId ||
            prelimHref(r.competition, r.year, r.stage) ||
            href?.(r) ? (
              <Link
                href={
                  r.raceId
                    ? nodeHref(r.raceId)
                    : (prelimHref(r.competition, r.year, r.stage) ?? href!(r)!)
                }
              >
                {r.competition}
              </Link>
            ) : (
              r.competition
            )}{" "}
            <span className="pf-muted pf-small">{r.stage}</span>
            {r.via && <span className="pf-muted pf-small">（{r.via}）</span>}
          </span>
          {r.rank && (
            <span
              className="sticker"
              data-tone={r.rank === 1 ? "red" : "plain"}
            >
              {r.rank === 1 ? "優勝" : `${r.rank}位`}
            </span>
          )}
        </li>
      ))}
    </ol>
  )

export const Sources: FC<{ info: NodeInfo }> = ({ info }) => (
  <ul className="pf-list pf-small">
    {info.sources.map((s) => (
      <li key={s.id}>
        {s.url ? (
          <a href={s.url} target="_blank" rel="noopener noreferrer">
            {s.name}
          </a>
        ) : (
          s.name
        )}{" "}
        <span className="pf-muted">
          {s.checked_at ? `確認日 ${s.checked_at}` : "未照合"}
          {s.notes && ` / ${s.notes}`}
        </span>
      </li>
    ))}
  </ul>
)

const subscribers = new Intl.NumberFormat("ja-JP", {
  notation: "compact",
  maximumSignificantDigits: 3,
})

export const Youtube: FC<{ info: NodeInfo }> = ({ info }) => (
  <ul className="pf-list">
    {info.youtube?.channels.map((c) => (
      <li key={c.url}>
        <a href={c.url} target="_blank" rel="noopener noreferrer">
          {c.title}
        </a>{" "}
        {c.subscribers !== null && (
          <span className="pf-muted">
            登録者 {subscribers.format(c.subscribers)}人
          </span>
        )}
      </li>
    ))}
  </ul>
)

// 本人の自己紹介（X のプロフィール欄）は出典として扱わず、引用として見せる
export const XAccounts: FC<{ info: NodeInfo }> = ({ info }) =>
  info.x && (
    <ul className="pf-list pf-x">
      {info.x.accounts.map((a) => (
        <li key={a.handle}>
          <a href={xUrl(a.handle)} target="_blank" rel="noopener noreferrer">
            X（旧Twitter） @{a.handle}
          </a>
          {a.name && <span className="pf-muted"> {a.name}</span>}
          {a.followers !== undefined && (
            <span className="pf-muted">
              {" "}
              フォロワー {subscribers.format(a.followers)}人
            </span>
          )}
          {a.description && (
            <blockquote className="pf-small">{a.description}</blockquote>
          )}
          {a.posts && a.posts.length > 0 && (
            <ul className="pf-x-posts pf-small">
              {a.posts.map((p) => (
                <li key={p.id}>
                  <blockquote>{p.text}</blockquote>
                  <a
                    className="pf-muted"
                    href={`${xUrl(a.handle)}/status/${p.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <time dateTime={p.created_at}>
                      {new Date(p.created_at).toLocaleString("ja-JP", {
                        timeZone: "Asia/Tokyo",
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </time>
                    の投稿
                  </a>
                </li>
              ))}
            </ul>
          )}
          {(a.location || a.url || a.created_at) && (
            <p className="pf-muted pf-small">
              {[
                a.location && `場所: ${a.location}`,
                a.created_at && `${a.created_at.slice(0, 7)}から利用`,
              ]
                .filter(Boolean)
                .join(" / ")}
              {a.url && (
                <>
                  {" "}
                  <a href={a.url} target="_blank" rel="noopener noreferrer">
                    {a.url.replace(/^https?:\/\//, "")}
                  </a>
                </>
              )}
            </p>
          )}
        </li>
      ))}
      {info.x.accounts.some((a) => a.description || a.posts?.length) && (
        <li className="pf-muted pf-small">
          X のプロフィール欄・最新投稿（{info.x.fetched_at}時点）より
        </li>
      )}
    </ul>
  )

const LINK_LABEL: Record<string, string> = {
  x: "X（旧Twitter）",
  instagram: "Instagram",
  youtube: "YouTube",
  tiktok: "TikTok",
  threads: "Threads",
  facebook: "Facebook",
  note: "note",
  line: "LINE",
}

// 「x.com/soshi1319」→「@soshi1319」。それ以外はドメイン以降を短く見せる
const linkText = (type: string, url: string) => {
  const u = new URL(url)
  const path = decodeURIComponent(u.pathname).replace(/\/$/, "")
  if (["x", "instagram", "tiktok", "threads"].includes(type))
    return `@${path.replace(/^\/@?/, "").split("/")[0]}`
  return `${u.hostname.replace(/^www\./, "")}${path}`
}

// 所属事務所の公式プロフィールに載っている本人の SNS・サイト
export const OfficialLinks: FC<{ info: NodeInfo }> = ({ info }) =>
  info.officialLinks && (
    <>
      <h3 className="pf-section pf-x">公式プロフィール掲載のリンク</h3>
      <ul className="pf-list">
        {info.officialLinks.items.map(({ type, url }) => (
          <li key={url}>
            <a href={url} target="_blank" rel="noopener noreferrer">
              {LINK_LABEL[type] ?? "Webサイト"} {linkText(type, url)}
            </a>
          </li>
        ))}
        <li className="pf-muted pf-small">
          吉本興業 公式プロフィール（{info.officialLinks.fetched_at}時点）より
        </li>
      </ul>
    </>
  )

// 劇場の定期公演に多数出る芸人もいるので直近だけ出し、残りは FANY の検索へ送る
const LIVES_SHOWN = 20
const weekday = new Intl.DateTimeFormat("ja-JP", {
  month: "numeric",
  day: "numeric",
  weekday: "short",
  timeZone: "UTC",
})

export const Lives: FC<{ info: NodeInfo }> = ({ info }) =>
  info.lives && (
    <>
      <ul className="pf-list">
        {info.lives.items.slice(0, LIVES_SHOWN).map((l) => (
          <li key={`${l.url} ${l.date} ${l.start} ${l.title}`}>
            <span className="pf-muted">
              {weekday.format(new Date(l.date))}
              {l.start && ` ${l.start}`}
            </span>{" "}
            <a href={l.url} target="_blank" rel="noopener noreferrer">
              {l.title}
            </a>{" "}
            {l.venue && info.lives?.venuePages?.[l.venue] ? (
              <Link
                className="pf-small"
                href={`/venues/${info.lives.venuePages[l.venue]}/`}
              >
                {l.venue}
              </Link>
            ) : (
              <span className="pf-muted pf-small">{l.venue}</span>
            )}
          </li>
        ))}
      </ul>
      <p className="pf-muted pf-small">
        {`${[...new Set(info.lives.items.map((l) => l.source))].join("・")}（${info.lives.fetched_at}時点）より。出演者は変更になる場合があります。`}
        {info.lives.items.length > LIVES_SHOWN &&
          ` ほか${info.lives.items.length - LIVES_SHOWN}件。`}{" "}
        {info.lives.items.some((l) => l.source === "FANYチケット") && (
          <a
            href={`${FANY}/search/event?keywords=${encodeURIComponent(info.name)}&search_type=search_string`}
            target="_blank"
            rel="noopener noreferrer"
          >
            FANY で最新情報を見る
          </a>
        )}
      </p>
    </>
  )

const PROGRAM_STATUS = { current: "出演中", past: "終了" }

export const Programs: FC<{ info: NodeInfo }> = ({ info }) =>
  info.programs && (
    <>
      <p className="pf-small pf-programs-head">
        <Badge tone="warn">Wikipedia記載・出典未照合</Badge>{" "}
        <a
          href={`https://ja.wikipedia.org/wiki/${encodeURIComponent(info.programs.page)}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          Wikipedia「{info.programs.page}」
        </a>
        <span className="pf-muted"> {info.programs.fetched_at}取得</span>
      </p>
      <ul className="pf-list">
        {info.programs.items.map((p) => (
          <li key={p.title}>
            {p.hasPage ? (
              <Link href={nodeHref(programId(p.title))}>{p.title}</Link>
            ) : (
              p.title
            )}
            {p.status && (
              <>
                {" "}
                <Badge tone={p.status === "current" ? "ok" : undefined}>
                  {PROGRAM_STATUS[p.status]}
                </Badge>
              </>
            )}
            {p.note && <span className="pf-muted pf-small"> {p.note}</span>}
          </li>
        ))}
      </ul>
    </>
  )

export const History: FC<{ info: NodeInfo }> = ({ info }) => (
  <ul className="pf-list pf-small">
    {info.history?.map((h) => (
      <li key={`${h.date}-${h.note}`}>
        <span className="pf-muted">{h.date}</span> {h.note}
      </li>
    ))}
  </ul>
)

export const SectionTitle: FC<{ children: ReactNode }> = ({ children }) => (
  <h3 className="pf-section">{children}</h3>
)

// 関係を種類ごとの節にまとめる。ここに無い種類は「関連する芸人」へ
// 3つ目は節のアンカー（要約からのページ内リンク先）
const LINK_SECTIONS: [string, string[], string][] = [
  ["コンビ・グループとメンバー", ["member", "former_member"], "members"],
  ["師弟関係", ["master"], "shitei"],
  ["同期・養成所", ["doki"], "doki"],
  ["賞レースで競った芸人", ["competition"], "finals"],
]

// 詳細パネル・詳細ページ共通の本文
export const Profile: FC<{
  info: NodeInfo
  renderOther: (l: LinkInfo) => ReactNode
  // 詳細ページでは節への目次を出す
  toc?: boolean
  // 詳細ページだけの節。top は経歴の直後、bottom は出典の直前に入れる。id は節のアンカー
  extra?: {
    title: string
    body: ReactNode
    position: "top" | "bottom"
    id?: string
  }[]
  // 詳細ページでプロフィール項目・賞レース記録を関連ページへリンクする
  factHrefs?: Record<string, string>
  resultHref?: (r: Result) => string | null
}> = ({ info, renderOther, toc, extra = [], factHrefs, resultHref }) => {
  // 芸人・コンビの番組共演は下の「テレビ出演番組」に出すので関係の一覧からは外す
  const rels = info.id.startsWith("v:")
    ? info
    : { ...info, links: info.links.filter((l) => l.kind !== "tv") }
  // [見出し, 本文, アンカー]。目次と本文で共用する。アンカーが無ければ s<番号>
  const sections: [string, ReactNode, string?][] = []
  const isPersonOrGroup = /^[pg]:/.test(info.id)

  // 基本情報（芸人・コンビは必ず表示）
  if (isPersonOrGroup || info.biography || info.facts.length > 0 || info.x)
    sections.push([
      info.id.startsWith("v:") ? "番組について" : "経歴・プロフィール",
      <div key="b">
        {info.biography && <p className="pf-lead">{info.biography}</p>}
        {relationSummary(info) && (
          <p className="pf-lead">{relationSummary(info)}</p>
        )}
        <Facts info={info} hrefs={factHrefs} />
        <XAccounts info={info} />
        <OfficialLinks info={info} />
        {info.profileChecked !== undefined && (
          <p className="pf-checked">
            {info.profileChecked ? (
              <Badge tone="ok">
                プロフィール出典確認日 {info.profileChecked}
              </Badge>
            ) : (
              <Badge tone="warn">
                プロフィールは出典未照合（確定情報ではありません）
              </Badge>
            )}
          </p>
        )}
        {!info.biography && isPersonOrGroup && (
          <p className="pf-muted pf-small">
            詳細な経歴・プロフィールは未登録です。情報をお持ちの方は{" "}
            <a
              href={`https://github.com/reload-co-jp/geinin/issues/new?title=${encodeURIComponent(`情報の追加: ${info.name}`)}&body=${encodeURIComponent(`https://geinin.reload.co.jp${nodeHref(info.id)}\n\n追加したい情報:\n根拠（URLなど）:`)}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              追加・修正を提案する
            </a>
          </p>
        )}
      </div>,
    ])
  for (const x of extra)
    if (x.position === "top") sections.push([x.title, x.body, x.id])
  const linkSections: [string, LinkInfo[], string?][] = info.id.startsWith("v:")
    ? [[`出演者（${rels.links.length}件）`, rels.links]]
    : rels.links.length === 0
      ? []
      : [
          ...LINK_SECTIONS,
          [
            "関連する芸人",
            Object.keys(EDGE_KINDS).filter(
              (k) => !LINK_SECTIONS.some(([, ks]) => ks.includes(k))
            ),
            "others",
          ] as [string, string[], string],
        ].flatMap(([title, kinds, anchor]): [string, LinkInfo[], string][] => {
          const links = rels.links.filter((l) => kinds.includes(l.kind))
          return links.length
            ? [[`${title}（${links.length}件）`, links, anchor]]
            : []
        })
  for (const [title, links, anchor] of linkSections)
    sections.push([
      title,
      info.id.startsWith("v:") ? (
        <Cast key={title} links={links} renderOther={renderOther} />
      ) : (
        <Links
          key={title}
          info={{ ...rels, links }}
          renderOther={renderOther}
        />
      ),
      anchor,
    ])
  if (info.results.length > 0)
    sections.push([
      `賞レース（${info.results.length}件）`,
      <Results key="r" info={info} href={resultHref} />,
      "races",
    ])
  if (info.lives)
    sections.push([
      `劇場・ライブ出演予定（${info.lives.items.length}件）`,
      <Lives key="l" info={info} />,
    ])
  if (info.youtube)
    sections.push([
      `YouTube（${info.youtube.fetched_at}時点）`,
      <Youtube key="y" info={info} />,
    ])
  if (info.programs)
    sections.push([
      `テレビ出演番組（バラエティなど ${info.programs.items.length}件）`,
      <Programs key="v" info={info} />,
    ])
  for (const x of extra)
    if (x.position === "bottom") sections.push([x.title, x.body, x.id])
  if (info.sources.length > 0 || /^[pg]:/.test(info.id))
    sections.push([
      "出典・確認状況",
      info.sources.length > 0 ? (
        <Sources key="s" info={info} />
      ) : (
        <p key="s" className="pf-text pf-muted">
          出典は未登録です。掲載内容は確定情報ではありません。
        </p>
      ),
    ])
  if (info.history) sections.push(["更新履歴", <History key="h" info={info} />])
  // 詳細ページ（toc あり）で長い記事だけ、段組みを分けて途中に広告を挟む
  const mid =
    toc && sections.length >= 4
      ? Math.ceil(sections.length / 2)
      : sections.length
  const renderSec = (
    [title, body, anchor]: (typeof sections)[number],
    i: number
  ) => (
    <section key={title} id={anchor ?? `s${i}`} className="pf-sec">
      <SectionTitle>{title}</SectionTitle>
      {body}
    </section>
  )
  return (
    <>
      <Stats info={info} />
      {toc && sections.length >= 3 && (
        <nav aria-label="目次" className="pf-toc">
          {sections.map(([title, , anchor], i) => (
            <a key={title} href={`#${anchor ?? `s${i}`}`}>
              {title}
            </a>
          ))}
        </nav>
      )}
      <div className="pf-secs">{sections.slice(0, mid).map(renderSec)}</div>
      {mid < sections.length && (
        <>
          <InArticleAd />
          <div className="pf-secs">
            {sections.slice(mid).map((s, i) => renderSec(s, mid + i))}
          </div>
        </>
      )}
    </>
  )
}
