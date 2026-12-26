import Link from "next/link"
import {
  byKind,
  editionCount,
  HREF,
  latest,
  multi,
  raceHref,
  RESULTS_HREF,
  RESULTS_TITLE,
  separator,
  TITLE,
  winnerHref,
  winnerPhoto,
  YEAR,
} from "@/app/tokushu/small-races/model"
import { Winners } from "@/app/tokushu/small-races/parts"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { InArticleAd } from "@/components/in-article-ad"
import { Photo } from "@/components/photo"
import { smallRaces } from "@/data/small-races"

const HEADING = RESULTS_TITLE.split("｜")[0]
const DESCRIPTION = `30-1グランプリ、替え歌最強トーナメント、山-1グランプリ、ダイナマイト関西など、小さな賞レース${smallRaces.length}大会の歴代優勝者一覧。${YEAR}年は${latest
  .slice(0, 4)
  .map(
    ({ race, edition }) =>
      `${race.name}が${edition.winners.join(separator(edition))}`
  )
  .join("、")}。`

export const metadata = {
  title: RESULTS_TITLE,
  description: DESCRIPTION,
  alternates: { canonical: RESULTS_HREF },
  openGraph: {
    title: RESULTS_TITLE,
    description: DESCRIPTION,
    url: RESULTS_HREF,
  },
  twitter: { title: RESULTS_TITLE, description: DESCRIPTION },
}

const css = `
.sr h2 { font-size: 1.15rem; margin: 2rem 0 .5rem; }
.sr h3 { font-size: 1rem; margin: 1.5rem 0 .25rem; scroll-margin-top: 4rem; }
.sr table { width: 100%; border-collapse: collapse; font-size: .9rem; }
.sr th, .sr td { padding: .4rem .35rem; border-bottom: 1px solid var(--line); text-align: left; overflow-wrap: anywhere; }
.sr th:first-child, .sr td:first-child { width: 7rem; white-space: nowrap; }
.sr td small { color: var(--muted); display: block; }
.sr-new { list-style: none; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 17rem), 1fr)); gap: .5rem; }
.sr-new li { display: flex; gap: .6rem; align-items: center; }
.sr-new li > span:last-child { min-width: 0; overflow-wrap: anywhere; }
.sr-new small { display: block; }
`

const Page = () => (
  <div className="page sr">
    <style>{css}</style>
    <Breadcrumbs
      items={[
        ["トップ", "/"],
        ["賞レース", "/races/"],
        ["小さな賞レースの結果", RESULTS_HREF],
      ]}
    />
    <h1 className="page-title">{HEADING}</h1>
    <p className="lead">
      番組の中の企画、芸人が仕掛けた大会、単発の大会、若手や事務所の大会など、
      {smallRaces.length}大会・のべ{editionCount}
      回の優勝者をまとめています。大会の背景や見どころは
      <Link href={HREF}>{TITLE.split("｜")[0]}</Link>で紹介しています。
    </p>

    <h2>{YEAR}年の優勝者</h2>
    <ul className="sr-new">
      {latest.map(({ race, edition }) => (
        <li key={race.id} className="rc-panel">
          <Photo src={winnerPhoto(edition.winners[0])} size={48} />
          <span>
            <small>
              <a href={`#${race.id}`}>{race.name}</a>
            </small>
            <b>
              <Winners edition={edition} />
            </b>
          </span>
        </li>
      ))}
    </ul>

    <h2>大会から探す</h2>
    <ul className="nd-chips">
      {smallRaces.map((r) => (
        <li key={r.id}>
          <a className="chip" href={`#${r.id}`}>
            {r.name}
          </a>
        </li>
      ))}
    </ul>

    <InArticleAd />

    {byKind.map((k, i) => (
      <section key={k.kind}>
        {i > 0 && <InArticleAd />}
        <h2>{k.title}</h2>
        {k.races.map((r) => (
          <section key={r.id}>
            <h3 id={r.id}>{r.name}</h3>
            <p className="pf-small">
              {r.host}。{r.status}。{" "}
              <Link href={raceHref(r)}>成り立ちとルール →</Link>
            </p>
            <table>
              <thead>
                <tr>
                  <th>回</th>
                  <th>優勝</th>
                </tr>
              </thead>
              <tbody>
                {r.editions.toReversed().map((e) => (
                  <tr key={e.label}>
                    <td className="num">
                      {e.label}
                      {e.year && !e.label.includes(String(e.year)) && (
                        <small>{e.year}年</small>
                      )}
                    </td>
                    <td>
                      <Winners edition={e} />
                      {e.note && <small>{e.note}</small>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="pf-small">
              出典:{" "}
              {r.sources.map(([label, url], i) => (
                <span key={url}>
                  {i > 0 && "、"}
                  <a href={url} rel="noopener noreferrer">
                    {label}
                  </a>
                </span>
              ))}
            </p>
          </section>
        ))}
      </section>
    ))}

    <InArticleAd />

    <h2 id="multi">2つ以上の大会で優勝した人・組</h2>
    <table>
      <thead>
        <tr>
          <th>優勝回数</th>
          <th>名前と大会</th>
        </tr>
      </thead>
      <tbody>
        {multi.map((m) => {
          const href = winnerHref(m.name)
          return (
            <tr key={m.name}>
              <td>
                <b className="num">{m.count}</b>回
              </td>
              <td>
                {href ? <Link href={href}>{m.name}</Link> : m.name}
                <small>
                  {m.races
                    .map((r) => `${r.race.name}（${r.labels.join("・")}）`)
                    .join("、")}
                </small>
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>

    <h2>掲載について</h2>
    <ul className="pf-small">
      <li>
        2026年12月23日時点で確認できた結果です。すべての小さな大会を網羅したものではありません。
      </li>
      <li>
        開催年を確認できなかった回は、回数だけを載せています。リンクのない名前は、当サイトに個別ページがない人・組です。
      </li>
      <li>
        コンビと、そのメンバー個人の優勝は分けて数えています。ここに載せた結果は、
        <Link href="/ranking/">賞レースのランキング</Link>には含みません。
      </li>
      <li>
        M-1グランプリやキングオブコント、おもしろ荘などの結果は
        <Link href="/races/">賞レース一覧</Link>にあります。
      </li>
    </ul>
  </div>
)

export default Page
