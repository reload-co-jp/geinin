import Link from "next/link"
import { FC, Fragment } from "react"
import { entityHref } from "@/app/ranking/shared"
import { featureMetadata } from "@/app/tokushu/feature"
import { Sources } from "@/app/tokushu/feature-page"
import { Section } from "@/app/tokushu/shared"
import { FeatureShell, Related } from "@/app/tokushu/shell"
import { InArticleAd } from "@/components/in-article-ad"
import { PROGRAMS, type Program } from "./data"
import { busiest, byArea, byDay, daysLabel, HREF, oldest, TITLE } from "./model"

const meta = {
  href: HREF,
  title: TITLE,
  description: `芸人がパーソナリティを務めるラジオのレギュラー番組${PROGRAMS.length}本を、放送局別と曜日別に整理。オールナイトニッポン、JUNK、TBSラジオ、ニッポン放送から大阪・名古屋の局まで、放送時間と出演者、番組公式サイトを掲載。`,
  published: "2026-12-31",
}

const extraCss = `
.rd-table { width: 100%; border-collapse: collapse; font-size: .9rem; margin-top: .5rem; }
.rd-table th, .rd-table td { padding: .5rem .35rem; border-bottom: 1px solid var(--line); text-align: left; vertical-align: top; overflow-wrap: anywhere; }
.rd-table .rd-key { width: 6.5rem; white-space: nowrap; }
.rd-table small { color: var(--muted); display: block; }
.rd-days { display: grid; }
.rd-days > div { scroll-margin-top: 7rem; }
`

const Who: FC<{ p: Program }> = ({ p }) =>
  p.who.map(([name, id], i) => (
    <Fragment key={name}>
      {i > 0 && "、"}
      {id ? (
        <Link href={entityHref({ id })!} prefetch={false}>
          {name}
        </Link>
      ) : (
        name
      )}
    </Fragment>
  ))

const Name: FC<{ p: Program }> = ({ p }) =>
  p.url ? (
    <a href={p.url} target="_blank" rel="noreferrer">
      {p.name}
    </a>
  ) : (
    p.name
  )

const names = (ps: { name: string }[]) =>
  ps.map((p) => `『${p.name}』`).join("、")

const Page = () => (
  <FeatureShell
    meta={meta}
    label="芸人のラジオ番組"
    lead={`芸人がパーソナリティを務めるラジオのレギュラー番組${PROGRAMS.length}本を、放送局別と曜日別にまとめました。東京・大阪・名古屋を中心とする局と、NHK、JFN系列の番組が対象です。`}
    points={[
      "ニッポン放送の『オールナイトニッポン』は、岡村隆史（木曜）、霜降り明星（金曜）、オードリー（土曜）が25時台を担当",
      "TBSラジオの『JUNK』は、火曜から金曜まで爆笑問題、山里亮太、おぎやはぎ、バナナマンの順",
      `開始年を確認できた番組で最も長いのは『${oldest[0].name}』で、${oldest[0].since}年から`,
      `掲載した番組のうち、担当が最も多いのは${busiest
        .map((h) => `${h.who[0]}の${h.programs.length}本`)
        .join("、")}（個人・組の名義ごと）`,
    ]}
    toc={[
      ...byArea.map((a): [string, string] => [a.id, a.title]),
      ["days", "曜日別の番組表"],
      ["oldest", "長く続く番組"],
      ["notes", "掲載の基準"],
    ]}
    extraCss={extraCss}
  >
    <p className="pf-small">
      深夜の時刻は放送局の表記に合わせ、「土曜25:00」のように書いています（日曜の午前1:00）。番組名のリンク先は番組の公式サイトです。
    </p>

    {byArea.map((a, i) => (
      <Fragment key={a.id}>
        {i > 0 && i % 4 === 0 && <InArticleAd />}
        <Section id={a.id} title={`${a.title}（${a.programs.length}本）`}>
          {a.id === "ann" && (
            <p>
              木曜は、2026年10月末でナインティナインの矢部浩之が卒業し、11月5日から岡村隆史が1人で担当しています。矢部は12月に、同じニッポン放送で『オモテのラジオ』を始めました。
            </p>
          )}
          {a.id === "national" && (
            <p>
              JFN系列の番組は、放送する局と時刻が地域によって違うことがあります。下の時刻は、多くの局に共通するものです。
            </p>
          )}
          <table className="rd-table">
            <thead>
              <tr>
                <th className="rd-key">放送</th>
                <th>番組・出演する芸人</th>
              </tr>
            </thead>
            <tbody>
              {a.programs.map((p) => (
                <tr key={p.name}>
                  <td className="rd-key">
                    {daysLabel(p.days)}
                    <br />
                    {p.from}〜{p.to}
                  </td>
                  <td>
                    <Name p={p} />
                    <br />
                    <Who p={p} />
                    <small>
                      {p.station}
                      {p.since && `・${p.since}年開始`}
                    </small>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>
      </Fragment>
    ))}

    <InArticleAd />

    <Section id="days" title="曜日別の番組表">
      <div className="rd-days">
        {byDay.map((d) => (
          <div key={d.day} id={`day-${d.day}`}>
            <h3>
              {d.day}曜日（{d.programs.length}本）
            </h3>
            <table className="rd-table">
              <tbody>
                {d.programs.map((p) => (
                  <tr key={p.name}>
                    <td className="rd-key">
                      {p.from}〜{p.to}
                    </td>
                    <td>
                      {p.name}
                      <small>{p.station}</small>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </div>
    </Section>

    <Section id="oldest" title="長く続く芸人のラジオ番組">
      <p>
        番組が始まった年を確認できた{oldest.length}
        本のうち、2010年までに始まったのは
        {names(oldest.filter((p) => p.since <= 2010))}
        です。放送枠や曜日、共演者が途中で変わった番組も含みます。
      </p>
    </Section>

    <section id="notes">
      <h2>掲載の基準と出典</h2>
      <ul className="pf-small">
        <li>
          芸人が番組の顔（パーソナリティや司会）を務め、毎週またはそれに近い間隔で放送される番組を載せています。アシスタントや曜日ごとのパートナー、ゲストとしての出演、5分以下の番組、ポッドキャストだけの番組は含みません。すべての番組を網羅したものではありません。
        </li>
        <li>
          放送枠と出演者は、radikoの番組表の2026年12月7日〜20日の放送分（一部は1月5日までの分も）をもとに確認しました。年末年始は特別編成で休止や時間変更があります。改編で変わることもあるので、最新の情報は番組の公式サイトで確かめてください。
        </li>
        <li>
          番組の開始年は、日本語版Wikipediaの各番組の記事によります（2026年12月31日時点）。
        </li>
        <li>
          主な出典:{" "}
          <Sources
            sources={[
              ["radiko 番組表", "https://radiko.jp/"],
              [
                "ライブドアニュース「矢部浩之『ナイナイのオールナイトニッポン』卒業」",
                "https://news.livedoor.com/article/detail/32523560/",
              ],
            ]}
          />
        </li>
      </ul>
    </section>

    <Related
      links={[
        ["/programs/", "テレビ番組別の出演芸人"],
        ["/programs/latest/", "最新の番組の出演芸人"],
        ["/schedule/", "劇場・ライブの出演予定"],
        ["/ranking/youtube/", "芸人のYouTubeランキング"],
      ]}
    />
  </FeatureShell>
)

export const metadata = featureMetadata(meta)
export default Page
