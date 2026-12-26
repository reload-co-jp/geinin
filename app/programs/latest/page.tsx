import Link from "next/link"
import { FC } from "react"
import { AdSplit } from "@/components/ad-split"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { InArticleAd } from "@/components/in-article-ad"
import { Photo } from "@/components/photo"
import { TV_PROGRAMS } from "@/data/tv-programs"
import { shortDate } from "@/lib/latest"
import { PAST_DAYS } from "@/lib/tv"
import { type Episode, fetchedAt, HREF, sections } from "./model"

export const metadata = {
  title: "最新のテレビ番組の出演芸人一覧",
  description:
    "バラエティ番組の今日・これからの放送と最近の放送回ごとに、出演するお笑い芸人・コンビをまとめた一覧",
  alternates: { canonical: HREF },
}

const css = `
.tv { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1rem; }
.tv-sec { display: grid; gap: .9rem; margin-top: 1rem; }
.tv-day { display: grid; gap: .6rem; scroll-margin-top: 8rem; }
.tv-day h3 { font-size: 1.05rem; }
.tv-list { list-style: none; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 440px), 1fr)); gap: .6rem; align-items: start; }
.tv-ep { display: grid; gap: .45rem; padding: .8rem .9rem; background: var(--surface); border: 1px solid var(--line); border-left: 5px solid var(--pop); border-radius: var(--radius); overflow-wrap: anywhere; min-width: 0; }
.tv-ep h4 { font-size: 1rem; line-height: 1.4; }
.tv-ep p { font-size: .8rem; line-height: 1.6; }
.tv-ep .meta { font-size: .72rem; color: var(--muted); }
.tv-cast { list-style: none; padding: 0; display: flex; flex-wrap: wrap; gap: .3rem; }
.tv-cast a { display: inline-flex; align-items: center; gap: .35rem; min-height: 2rem; font-size: .8rem; font-weight: 700; text-decoration: none; padding: .15rem .65rem .15rem .2rem; border-radius: 999px; background: var(--surface-2); }
.tv-cast a:hover { text-decoration: underline; }
.tv-cast .photo { width: 26px; height: 26px; border-radius: 50%; object-fit: cover; object-position: top; }
.tv-ep summary { font-size: .75rem; color: var(--muted); cursor: pointer; }
`

const Card: FC<{ e: Episode }> = ({ e }) => (
  <li className="tv-ep">
    <h4>
      {e.programHref ? (
        <Link href={e.programHref} prefetch={false}>
          {e.program}
        </Link>
      ) : (
        e.program
      )}
    </h4>
    {e.subtitle && <p>{e.subtitle}</p>}
    <p className="meta">
      {e.station && `${e.station} / `}芸人{e.comedians.length}組 /{" "}
      <a href={e.url} target="_blank" rel="noopener noreferrer">
        放送内容（WEBザテレビジョン）
      </a>
    </p>
    <ul className="tv-cast">
      {e.comedians.map((c) => (
        <li key={c.id}>
          <Link href={c.href} prefetch={false}>
            <Photo src={c.photo} size={26} />
            {c.name}
          </Link>
        </li>
      ))}
    </ul>
    {e.others.length > 0 && (
      <details>
        <summary>そのほかの出演者（{e.others.length}）</summary>
        <p>{e.others.join("・")}</p>
      </details>
    )}
  </li>
)

const Section: FC<{
  id: string
  title: string
  days: [string, Episode[]][]
}> = ({ id, title, days }) =>
  days.length > 0 && (
    <section className="tv-sec" aria-labelledby={id}>
      <h2 className="section-title" id={id}>
        {title}
      </h2>
      <AdSplit items={days} size={3}>
        {(part) =>
          part.map(([date, es]) => (
            <div className="tv-day" key={date} id={`d-${date}`}>
              <h3>
                <time dateTime={date}>{shortDate(date)}</time>
              </h3>
              <ul className="tv-list">
                {es.map((e) => (
                  <Card key={e.url} e={e} />
                ))}
              </ul>
            </div>
          ))
        }
      </AdSplit>
    </section>
  )

const { today, upcoming, recent } = sections
const days = [...today, ...upcoming, ...recent]

const Page: FC = () => (
  <div className="tv" style={{ maxWidth: 1000, margin: "0 auto" }}>
    <style>{css}</style>
    <Breadcrumbs
      items={[
        ["トップ", "/"],
        ["番組", "/programs/"],
        ["最新の番組の出演芸人", HREF],
      ]}
    />
    <h1 className="section-title">最新のテレビ番組の出演芸人</h1>
    <p style={{ fontSize: ".85rem", color: "var(--muted)" }}>
      芸人がよく出演する{TV_PROGRAMS.length}番組の、これからの放送と直近
      {PAST_DAYS}日の放送回。出演者は WEBザテレビジョンの放送内容（{fetchedAt}
      時点）によるもので、変更になる場合があります。当サイトに登録のない芸人や、同名の登録が複数ある芸人は「そのほかの出演者」に入ります。
    </p>
    {days.length > 0 ? (
      <nav aria-label="放送日">
        <ul className="nd-chips">
          {days.map(([date, es]) => (
            <li key={date}>
              <a className="chip" href={`#d-${date}`}>
                {shortDate(date)}
                <small>{es.length}番組</small>
              </a>
            </li>
          ))}
        </ul>
      </nav>
    ) : (
      <p>いま載せられる放送回がありません。</p>
    )}
    <Section id="today" title="今日の放送" days={today} />
    <Section id="upcoming" title="これからの放送" days={upcoming} />
    <InArticleAd />
    <Section id="recent" title="最近の放送" days={recent} />
    <p className="nd-more">
      <Link href="/programs/">番組ごとの出演芸人を見る →</Link>
    </p>
  </div>
)

export default Page
