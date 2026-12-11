import { readdirSync } from "node:fs"
import Link from "next/link"
import { FC } from "react"
import { Photo } from "@/components/photo"
import livesDump from "@/data/lives.json"
import { db, edgeIndex, graph, sameName, today } from "@/lib/db"
import { linksOf, nodeHref } from "@/lib/graph"
import {
  ageOn,
  birthdaysOn,
  buzzing,
  mergeNews,
  shortDate,
  strictNews,
  upcomingLives,
} from "@/lib/latest"
import type { LivesDump } from "@/lib/lives"
import {
  formatFetchedAt,
  NEWS_DIR,
  readNewsShard,
  type NewsEntry,
} from "@/lib/news"

// トップの「いまの芸人」: 最新ニュース・話題の芸人・直近のライブ・今日が誕生日の芸人。
// 静的書き出しなので、毎日のデプロイ（6:00 JST）時点の情報になる

const node = (id: string) => graph.nodes.get(id)
const name = (id: string) => node(id)?.label ?? id
const hasPhoto = (id: string) => Boolean(node(id)?.photo)

// 全シャードを順に読み、本人の記事だけを 1 本のタイムラインにまとめる
let newsFetchedAt = ""
function* newsEntries(): Generator<[string, NewsEntry]> {
  for (const file of readdirSync(NEWS_DIR).filter((f) => f.endsWith(".json")))
    for (const [id, entry] of Object.entries(
      readNewsShard(NEWS_DIR, file.slice(0, -5))
    )) {
      const k = node(id)?.kind
      if (k !== "person" && k !== "group") continue
      // 同名の芸人がいると、記事がどちらのものか分からないので外す
      if (sameName(id).length) continue
      if (entry.fetched_at > newsFetchedAt) newsFetchedAt = entry.fetched_at
      yield [id, entry]
    }
}
const articles = mergeNews(newsEntries(), (id, items) =>
  strictNews(
    items,
    name(id),
    // 相方・コンビ名・師弟など関係者の名前が見出しにあれば本人の記事とみなす
    linksOf(edgeIndex, id)
      .filter((l) => /^[pg]:/.test(l.other) && l.edge.kind !== "doki")
      .map((l) => name(l.other))
  )
)
const newsCount = new Map<string, number>()
const buzz = buzzing(articles, { days: 30, hasPhoto })
for (const b of buzz) newsCount.set(b.id, b.count)
const trending = buzz.slice(0, 12)
// 同じ顔ぶれの記事は似た話題なので 1 件だけ出す
const latest = articles
  .filter(
    (a, i) => articles.findIndex((x) => x.nodes.join() === a.nodes.join()) === i
  )
  .slice(0, 8)

// 話題・写真・関係の多さで「知られた出演者」を点数化し、注目の公演を選ぶ
const fame = (id: string) =>
  (newsCount.get(id) ?? 0) * 2 +
  (hasPhoto(id) ? 1 : 0) +
  Math.min((edgeIndex.get(id) ?? []).length, 30) / 10
const lives = [
  ...upcomingLives((livesDump as LivesDump).lives, {
    today,
    days: 3,
    score: fame,
  }),
].map(([date, ls]) => {
  // 同じ劇場の回違いが並ばないよう、1日1劇場1公演にする
  const place = (l: (typeof ls)[number]) => l.venue ?? l.title
  const picked = ls.filter(
    (l, i) => ls.findIndex((x) => place(x) === place(l)) === i
  )
  return [date, picked.slice(0, 3)] as const
})

const birthdays = birthdaysOn(db.people, today)
  .map((p) => ({ ...p, nid: `p:${p.id}` }))
  .toSorted((a, b) => fame(b.nid) - fame(a.nid))
  .slice(0, 10)

const css = `
.now { display: grid; gap: 1.1rem; }
.now-head { display: flex; align-items: center; flex-wrap: wrap; gap: .4rem 1rem; }
.now-head h2 { font-size: clamp(1.4rem, 3.4vw, 2rem); }
.now-head p { color: var(--muted); font-size: .8rem; }
.live-dot { display: inline-flex; align-items: center; gap: .4rem; font-weight: 800; font-size: .8rem; letter-spacing: .12em; color: var(--accent-text); width: 100%; }
.live-dot::before { content: ""; width: .6rem; height: .6rem; border-radius: 50%; background: var(--accent); animation: now-pulse 1.6s ease-in-out infinite; }
@keyframes now-pulse { 50% { opacity: .25; } }
@media (prefers-reduced-motion: reduce) { .live-dot::before { animation: none; } }
.trend { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(150px, 1fr); gap: .75rem; overflow-x: auto; padding: .2rem .1rem .8rem; scroll-snap-type: x mandatory; }
.trend a { scroll-snap-align: start; position: relative; display: grid; gap: .35rem; justify-items: center; text-align: center; text-decoration: none; padding: 1rem .7rem .8rem; background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); }
.trend a:hover { border-color: var(--pop-text); }
.trend .photo { width: 88px; height: 88px; border-radius: 50%; object-fit: cover; object-position: top; border: 3px solid var(--pop); }
.trend b { font-size: .98rem; line-height: 1.3; }
.trend small { font-size: .7rem; line-height: 1.4; max-height: 2.8em; color: var(--muted); font-weight: 400; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.trend .rk { position: absolute; top: .4rem; left: .55rem; font-family: var(--display); font-size: 1.2rem; color: var(--muted); }
.trend a:nth-child(-n+3) .rk { color: var(--accent); }
.trend .cnt { font-size: .7rem; font-weight: 800; color: var(--pop-text); }
.now-grid { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); gap: 2rem; align-items: start; }
.panel { display: grid; gap: .8rem; }
.panel h3 { font-size: 1.15rem; display: flex; align-items: baseline; justify-content: space-between; gap: .5rem; border-bottom: 3px solid var(--ink); padding-bottom: .3rem; }
.panel h3 small { font-size: .7rem; color: var(--muted); font-weight: 400; }
.news { list-style: none; padding: 0; display: grid; }
.news li { display: grid; gap: .3rem; padding: .75rem 0; border-bottom: 1px dashed var(--line); }
.news .meta { font-size: .7rem; color: var(--muted); font-weight: 800; display: flex; gap: .6rem; }
.news .meta time { color: var(--accent-text); }
.news a.ttl { text-decoration: none; font-weight: 700; line-height: 1.5; }
.news a.ttl:hover { text-decoration: underline 2px var(--accent); }
.who { display: flex; flex-wrap: wrap; gap: .3rem; }
.who a { display: inline-flex; align-items: center; gap: .3rem; font-size: .72rem; font-weight: 800; text-decoration: none; padding: .1rem .5rem .1rem .15rem; border-radius: 999px; background: var(--surface-2); }
.who a:hover { background: var(--pop); }
.who .photo { width: 22px; height: 22px; border-radius: 50%; object-fit: cover; object-position: top; }
.lives { display: grid; gap: .9rem; }
.day { display: grid; gap: .5rem; }
.day-label { font-family: var(--display); font-size: 1.05rem; }
.day-label span { font-family: inherit; font-size: .7rem; margin-left: .4rem; vertical-align: middle; }
.gig { display: grid; gap: .35rem; padding: .7rem .9rem; background: var(--surface); border: 1px solid var(--line); border-left: 5px solid var(--pop); border-radius: var(--radius); }
.gig a.ttl { text-decoration: none; font-weight: 800; line-height: 1.4; }
.gig .meta { font-size: .72rem; color: var(--muted); }
.bday { display: flex; flex-wrap: wrap; gap: .6rem; }
.bday a { display: grid; justify-items: center; gap: .2rem; width: 5.2rem; text-align: center; text-decoration: none; font-size: .78rem; font-weight: 800; line-height: 1.3; }
.bday .photo { width: 64px; height: 64px; border-radius: 50%; object-fit: cover; object-position: top; border: 3px solid var(--accent); }
.bday small { font-weight: 400; color: var(--muted); font-size: .68rem; }
.src { font-size: .72rem; color: var(--muted); }
@media (max-width: 860px) {
  .now-grid { grid-template-columns: 1fr; }
}
`

const Who: FC<{ ids: string[]; max?: number }> = ({ ids, max = 4 }) => (
  <span className="who">
    {ids.slice(0, max).map((id) => (
      <Link key={id} href={nodeHref(id)}>
        <Photo src={node(id)?.photo} size={22} />
        {name(id)}
      </Link>
    ))}
    {ids.length > max && (
      <span className="src" style={{ alignSelf: "center" }}>
        ほか{ids.length - max}組
      </span>
    )}
  </span>
)

const dayName = (date: string) =>
  date === today
    ? "今日"
    : date === new Date(Date.parse(today) + 864e5).toISOString().slice(0, 10)
      ? "明日"
      : null

export const Now: FC = () => {
  if (!trending.length && !latest.length && !lives.length) return null
  return (
    <section className="now" aria-labelledby="now-title">
      <style>{css}</style>
      <div className="now-head">
        <span className="live-dot">NOW</span>
        <h2 id="now-title">いま話題の芸人</h2>
        <p>直近30日のニュース見出しによく名前が出た芸人</p>
      </div>

      {trending.length > 0 && (
        <div className="trend">
          {trending.map((t, i) => (
            <Link key={t.id} href={nodeHref(t.id)}>
              <span className="rk">{i + 1}</span>
              <Photo src={node(t.id)?.photo} size={88} />
              <b>{name(t.id)}</b>
              <span className="cnt">最新 {shortDate(t.latest.date)}</span>
              <small>{t.latest.title}</small>
            </Link>
          ))}
        </div>
      )}

      <div className="now-grid">
        {latest.length > 0 && (
          <div className="panel">
            <h3>
              最新ニュース
              <small>
                Google News（{formatFetchedAt(newsFetchedAt)} 取得）
              </small>
            </h3>
            <ul className="news">
              {latest.map((a) => (
                <li key={a.link}>
                  <span className="meta">
                    <time dateTime={a.date}>{shortDate(a.date)}</time>
                    <span>{a.source}</span>
                  </span>
                  <a
                    className="ttl"
                    href={a.link}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {a.title}
                  </a>
                  <Who ids={a.nodes} />
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="panel" style={{ gap: "2rem" }}>
          {lives.length > 0 && (
            <div className="panel">
              <h3>
                直近のお笑いライブ
                <Link href="/venues/" style={{ fontSize: ".75rem" }}>
                  劇場一覧 →
                </Link>
              </h3>
              <div className="lives">
                {lives.map(([date, ls]) => (
                  <div className="day" key={date}>
                    <span className="day-label">
                      {shortDate(date)}
                      {dayName(date) && (
                        <span className="sticker" data-tone="red">
                          {dayName(date)}
                        </span>
                      )}
                    </span>
                    {ls.map((l) => (
                      <article className="gig" key={l.url + l.start + l.title}>
                        <a
                          className="ttl"
                          href={l.url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {l.title}
                        </a>
                        <span className="meta">
                          {[l.start && `${l.start} 開演`, l.venue, l.source]
                            .filter(Boolean)
                            .join(" / ")}
                        </span>
                        <Who
                          ids={l.cast.toSorted((a, b) => fame(b) - fame(a))}
                        />
                      </article>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          )}

          {birthdays.length > 0 && (
            <div className="panel">
              <h3>
                今日が誕生日の芸人
                <small>{shortDate(today)}</small>
              </h3>
              <div className="bday">
                {birthdays.map((p) => (
                  <Link key={p.id} href={nodeHref(p.nid)}>
                    <Photo src={node(p.nid)?.photo} size={64} />
                    {p.name}
                    <small>{ageOn(p.birth_date!, today)}歳</small>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
