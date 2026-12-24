import Link from "next/link"
import { FC } from "react"
import { entityHref } from "@/app/ranking/shared"
import { featureMetadata } from "@/app/tokushu/feature"
import { Sources, Who } from "@/app/tokushu/feature-page"
import { leaders, Section } from "@/app/tokushu/shared"
import { FeatureShell, Related } from "@/app/tokushu/shell"
import { InArticleAd } from "@/components/in-article-ad"
import { finalists, firstRound, schedule, SOURCES } from "./data"
import {
  champions,
  contenders,
  firstFinalHopes,
  HREF,
  lastFinal,
  POINTS,
  SEED_YEARS,
  seeds,
  TITLE,
  YEAR,
} from "./model"

const DESCRIPTION = `R-1グランプリ${YEAR}の予選日程、賞金、出場資格、シードの条件をまとめました。1回戦は2026年11月2日〜12月25日、2回戦は2027年1月7日〜14日。過去3大会の成績から見た優勝候補の注目芸人と、歴代優勝者も紹介。`

const meta = {
  href: HREF,
  title: TITLE,
  description: DESCRIPTION,
  published: "2026-12-24",
}
export const metadata = featureMetadata(meta)

const css = `
.r1 { width: 100%; border-collapse: collapse; font-size: .9rem; }
.r1 th, .r1 td { padding: .5rem .35rem; border-bottom: 1px solid var(--line); text-align: left; vertical-align: top; line-height: 1.7; }
.r1 thead th, .r1 th { white-space: nowrap; }
.r1 small { color: var(--muted); }
`

const Name: FC<{ id: string; name: string }> = ({ id, name }) => {
  const href = entityHref({ id })
  return href ? <Link href={href}>{name}</Link> : name
}

const Page = () => (
  <FeatureShell
    meta={meta}
    label={`R-1グランプリ${YEAR}`}
    lead={`ひとり芸の日本一を決めるR-1グランプリの第25回大会、「R-1グランプリ${YEAR}」の日程と規定、優勝候補をまとめました。`}
    points={[
      ...(finalists.length ? [] : ["決勝進出者はまだ発表されていません"]),
      "決勝は2027年春の予定。日付は未発表（2026年12月24日時点）",
      "2回戦は2027年1月7日〜14日に大阪と東京で開催",
      `優勝賞金は500万円。前回王者は${champions[0].name}`,
    ]}
    toc={[
      ["schedule", "日程"],
      ["rules", "賞金・出場資格・シード"],
      ["contenders", "優勝候補"],
      ["hopes", "初の決勝をねらう芸人"],
      ["last", `${YEAR - 1}年の決勝結果`],
      ["champions", "歴代優勝者"],
    ]}
    extraCss={css}
  >
    {finalists.length > 0 && (
      <Section id="finalists" title={`R-1グランプリ${YEAR}の決勝進出者`}>
        <p>
          <Who who={finalists} />
        </p>
      </Section>
    )}
    <Section id="schedule" title={`R-1グランプリ${YEAR}の日程`}>
      <div className="sfa-scroll">
        <table className="r1">
          <thead>
            <tr>
              <th>回戦</th>
              <th>日程と会場</th>
              <th>ネタ時間</th>
            </tr>
          </thead>
          <tbody>
            {schedule.map((r) => (
              <tr key={r.round}>
                <th scope="row">{r.round}</th>
                <td>
                  {r.dates.length
                    ? r.dates.map((d) => (
                        <div key={d.when}>
                          {d.when}
                          <br />
                          <small>
                            {d.place}・{d.venue}
                          </small>
                        </div>
                      ))
                    : "未発表"}
                  {r.note && (
                    <div>
                      <small>{r.note}</small>
                    </div>
                  )}
                </td>
                <td>{r.time}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Section>

    <Section id="rules" title="賞金・出場資格・シードの条件">
      <ul>
        <li>
          <b>優勝賞金:</b> 500万円
        </li>
        <li>
          <b>出場資格:</b>{" "}
          プロ・アマ、所属事務所の有無、芸歴を問いません。エントリーは2026年9月19日〜10月18日で、受け付けは終わっています。
        </li>
        <li>
          <b>シード:</b> {SEED_YEARS.join("年・")}
          年大会の準々決勝進出者は1回戦が免除され、2回戦から出場します。
        </li>
        <li>
          <b>前回の参加者数:</b> 過去最多の6,171人
        </li>
      </ul>
      <p>1回戦には{firstRound.join("、")}らが出場すると紹介されています。</p>
    </Section>

    <InArticleAd />

    <Section
      id="contenders"
      title="過去3大会の成績から見た優勝候補"
      rows={contenders}
      unit="点"
    >
      <p>
        {SEED_YEARS[0]}〜{SEED_YEARS.at(-1)}
        年の決勝進出を{POINTS.final}点、準決勝進出を{POINTS.semi}
        点として合計しました。最も高いのは{leaders(contenders)}の
        {contenders[0].value}点です。歴代の優勝者は除いています。
      </p>
      <p className="pf-small">
        {YEAR}
        年大会へのエントリーを確認したものではなく、出場しない芸人を含むことがあります。点数は当サイト独自の目安です。
      </p>
    </Section>

    <Section id="hopes" title="初の決勝進出をねらう芸人">
      <p>
        R-1の決勝にはまだ進んでいないものの、過去3大会で2回以上準決勝に進んだ芸人です。
      </p>
      <ul>
        {firstFinalHopes.map((s) => (
          <li key={s.id}>
            <Name id={s.id} name={s.name} />（{s.years}）
          </li>
        ))}
      </ul>
      <p className="pf-small">
        過去3大会で準決勝以上に進んだのは{seeds.length}
        人で、全員が1回戦免除の条件を満たします。準々決勝で敗れた芸人の記録は当サイトに登録がないため、ここには含みません。
      </p>
    </Section>

    <Section id="last" title={`R-1グランプリ${YEAR - 1}の決勝結果`}>
      <ol>
        {lastFinal.map((f) => (
          <li key={f.id} value={f.rank ?? undefined}>
            <Name id={f.id} name={f.name} />
          </li>
        ))}
      </ol>
      <p>
        <Link href={`/races/r1/${YEAR - 1}/`}>
          R-1グランプリ{YEAR - 1}の詳しい結果を見る
        </Link>
      </p>
    </Section>

    <Section id="champions" title="R-1グランプリの歴代優勝者">
      <table className="r1">
        <thead>
          <tr>
            <th>年</th>
            <th>優勝者</th>
            <th>現在の所属</th>
          </tr>
        </thead>
        <tbody>
          {champions.map((c) => (
            <tr key={c.year}>
              <th scope="row">
                <Link href={`/races/r1/${c.year}/`}>{c.year}</Link>
              </th>
              <td>
                <Name id={c.id} name={c.name} />
              </td>
              <td>{c.agency}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Section>

    <section>
      <h2>出典</h2>
      <p className="pf-small">
        日程と規定は
        <Sources sources={SOURCES} />
        によります（2026年12月24日に確認）。準々決勝以降の日程や決勝進出者は、発表され次第このページに追記します。過去の成績は当サイトの登録データから集計しました。
      </p>
    </section>
    <Related
      links={[
        ["/races/r1/", "R-1グランプリの歴代決勝"],
        ["/ranking/semifinals-r1/", "R-1の準決勝進出回数ランキング"],
        ["/tokushu/no-finals/", "決勝未進出の実力者"],
        ["/tokushu/m1-2026/", "M-1グランプリ2026 結果"],
      ]}
    />
  </FeatureShell>
)

export default Page
