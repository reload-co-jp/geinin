import Link from "next/link"
import { FC, Fragment } from "react"
import { entityHref } from "@/app/ranking/shared"
import { featureMetadata } from "@/app/tokushu/feature"
import { Sources } from "@/app/tokushu/feature-page"
import { Section } from "@/app/tokushu/shared"
import { FeatureShell, Related } from "@/app/tokushu/shell"
import { InArticleAd } from "@/components/in-article-ad"
import { CONTESTS, SOURCES } from "./data"
import {
  byUniv,
  byYear,
  HREF,
  intercollege,
  major,
  minor,
  peak,
  people,
  TITLE,
  unknownYear,
  winCounts,
  type Person,
} from "./model"

const top = byUniv[0]
const meta = {
  href: HREF,
  title: TITLE,
  description: `大学のお笑いサークルや落語研究会からプロになった芸人${people.length}人を、出身大学別と学年別に整理。${byUniv
    .slice(0, 4)
    .map((u) => `${u.univ}${u.people.length}人`)
    .join("、")}など。NOROSHI、大学芸会、大学生M-1グランプリの歴代優勝も掲載。`,
  published: "2026-12-30",
}

const extraCss = `
.dg-table { width: 100%; border-collapse: collapse; font-size: .9rem; margin-top: .5rem; }
.dg-table th, .dg-table td { padding: .45rem .35rem; border-bottom: 1px solid var(--line); text-align: left; vertical-align: top; overflow-wrap: anywhere; }
.dg-table th { font-weight: bold; }
.dg-table .dg-key { width: 5.5rem; white-space: nowrap; }
.dg-table small { color: var(--muted); display: block; }
.dg-years { display: grid; margin: .75rem 0 0; }
.dg-years > div { padding: .75rem 0; border-bottom: 1px solid var(--line); scroll-margin-top: 7rem; }
.dg-years dt { font-weight: bold; }
.dg-years dt small { color: var(--muted); font-weight: normal; margin-left: .5em; }
.dg-years dd { margin: .2rem 0 0; font-size: .9rem; line-height: 1.9; }
`

const Name: FC<{ p: Person }> = ({ p }) =>
  p.who ? (
    <Link href={entityHref({ id: p.who })!} prefetch={false}>
      {p.label}
    </Link>
  ) : (
    p.label
  )

const circleText = (p: Person) => `${p.circle}${p.circleOnly ? "（※）" : ""}`

const yearText = (p: Person) =>
  p.year === null ? "非公表・不明" : `${p.year}年度`

const Page = () => (
  <FeatureShell
    meta={meta}
    label="大学生お笑い出身の芸人"
    lead={`大学のお笑いサークルや落語研究会（落研）で活動し、プロになった芸人${people.length}人を、出身大学別と学年別に整理しました。`}
    points={[
      `大学別の最多は${top.univ}の${top.people.length}人（うち${top.people.filter((p) => p.circleOnly).length}人はサークルの所属だけを確認）。${byUniv
        .slice(1, 4)
        .map((u) => `${u.univ}${u.people.length}人`)
        .join("、")}と続く`,
      `学年別の最多は${peak.year}年度生まれの${peak.people.length}人`,
      `${intercollege.length}人は、在籍した大学とは別の大学のサークルで活動した`,
      `NOROSHI、大学芸会、大学生M-1グランプリの優勝は、合わせて${winCounts[0].univ}が最多の${winCounts[0].count}回`,
    ]}
    toc={[
      ["univ", "出身大学別"],
      ...major.map((u): [string, string] => [`univ-${u.univ}`, u.univ]),
      ["univ-other", "そのほかの大学"],
      ["year", "学年別"],
      ["contests", "学生大会の歴代優勝"],
      ["notes", "掲載の基準"],
    ]}
    extraCss={extraCss}
  >
    <Section id="univ" title="出身大学別の一覧">
      <p>
        在籍した大学で分け、大学ごとに上の学年から並べています。学年は「何年度生まれか」で表します。中退した人も含みます。
      </p>
      <p className="pf-small">
        ※は在籍した大学を確認できず、サークルの大学に入れた人です。
      </p>
    </Section>

    {major.map((u, i) => (
      <Fragment key={u.univ}>
        {i > 0 && i % 3 === 0 && <InArticleAd />}
        <Section
          id={`univ-${u.univ}`}
          title={`${u.univ}出身の芸人（${u.people.length}人）`}
        >
          <table className="dg-table">
            <thead>
              <tr>
                <th className="dg-key">学年</th>
                <th>芸人・サークル</th>
              </tr>
            </thead>
            <tbody>
              {u.people.map((p) => (
                <tr key={p.label}>
                  <td className="dg-key">{yearText(p)}</td>
                  <td>
                    <Name p={p} />
                    <small>{circleText(p)}</small>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>
      </Fragment>
    ))}

    <Section id="univ-other" title="そのほかの大学出身の芸人">
      <table className="dg-table">
        <thead>
          <tr>
            <th>大学</th>
            <th>芸人・学年・サークル</th>
          </tr>
        </thead>
        <tbody>
          {minor.map((u) => (
            <tr key={u.univ}>
              <th scope="row">{u.univ}</th>
              <td>
                {u.people.map((p) => (
                  <div key={p.label}>
                    <Name p={p} />
                    <small>
                      {yearText(p)}・{circleText(p)}
                    </small>
                  </div>
                ))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Section>

    <InArticleAd />

    <Section id="year" title="学年別の一覧">
      <p>
        生年月日をもとに、同じ学年（4月2日から翌年4月1日生まれ）でまとめ、若い学年から並べました。浪人や留年があるため、大学の入学年度やサークルの期とは一致しないことがあります。
      </p>
      <dl className="dg-years">
        {byYear.map((y) => (
          <div key={y.year} id={`year-${y.year}`}>
            <dt>
              {y.year}年度生まれ
              <small>{y.people.length}人</small>
            </dt>
            <dd>
              {y.people.map((p, i) => (
                <Fragment key={p.label}>
                  {i > 0 && "、"}
                  <Name p={p} />
                  <span className="pf-small">
                    ＝{p.univ}
                    {p.circleOnly && "※"}
                  </span>
                </Fragment>
              ))}
            </dd>
          </div>
        ))}
        <div>
          <dt>
            学年を確認できない人<small>{unknownYear.length}人</small>
          </dt>
          <dd>
            {unknownYear.map((p, i) => (
              <Fragment key={p.label}>
                {i > 0 && "、"}
                <Name p={p} />
                <span className="pf-small">
                  ＝{p.univ}
                  {p.circleOnly && "※"}
                </span>
              </Fragment>
            ))}
          </dd>
        </div>
      </dl>
    </Section>

    <InArticleAd />

    <section id="contests">
      <h2>学生お笑いの大会の歴代優勝</h2>
      <p>
        大学別の優勝回数は、
        {winCounts
          .slice(0, 5)
          .map((w) => `${w.univ}${w.count}回`)
          .join("、")}
        の順です（3大会の合計。合同のコンビはそれぞれの大学に数えています）。大学生M-1グランプリ2019を制したモザンレーションは、1年生での優勝でした。
      </p>
      {CONTESTS.map((c) => (
        <Fragment key={c.id}>
          <h3 id={c.id}>{c.name}</h3>
          <p>{c.about}</p>
          <table className="dg-table">
            <thead>
              <tr>
                <th className="dg-key">年</th>
                <th>優勝・サークル</th>
              </tr>
            </thead>
            <tbody>
              {c.wins.map(([year, winner, circle]) => (
                <tr key={year}>
                  <td className="dg-key">{year}年</td>
                  <td>
                    {winner}
                    <small>{circle}</small>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Fragment>
      ))}
    </section>

    <section id="notes">
      <h2>掲載の基準と出典</h2>
      <ul className="pf-small">
        <li>
          大学のお笑いサークルか落語研究会での活動が確認でき、プロの芸人として活動した人を載せています。落語家と、プロとしての活動を確認できない学生は含みません。すべての出身者を網羅したものではありません。
        </li>
        <li>
          大学とサークルは、2026年12月30日時点の日本語版
          Wikipediaの各芸人・サークル・大会の記事で確認しました。大島育宙の大学は
          <a
            href="https://www.tokyo-sports.co.jp/articles/-/71338"
            target="_blank"
            rel="noreferrer"
          >
            東スポWEBの記事
          </a>
          によります。
        </li>
        <li>
          主な出典: <Sources sources={SOURCES} />
        </li>
      </ul>
    </section>

    <Related
      links={[
        ["/age/", "年齢別の芸人一覧"],
        ["/doki/", "デビュー年別の芸人一覧"],
        ["/nsc/", "NSCの期別の芸人一覧"],
        ["/from/", "出身地別の芸人一覧"],
        ["/ranking/", "賞レースランキング"],
      ]}
    />
  </FeatureShell>
)

export const metadata = featureMetadata(meta)
export default Page
