import Link from "next/link"
import { Fragment } from "react"
import { entityHref } from "@/app/ranking/shared"
import { featureMetadata } from "@/app/tokushu/feature"
import { leaders, Section } from "@/app/tokushu/shared"
import { FeatureShell, Related } from "@/app/tokushu/shell"
import { InArticleAd } from "@/components/in-article-ad"
import { graph } from "@/lib/db"
import {
  counts,
  editions,
  former,
  HREF,
  label,
  LATEST,
  TITLE,
  winners,
} from "./model"

const latest = editions[0]
const DESCRIPTION = `M-1グランプリ決勝の歴代審査員を、2001年の第1回から${LATEST}年まで年ごとに一覧で紹介。審査員を務めたのは${counts.length}人で、最多は${leaders(counts)}の${counts[0].value}回。${LATEST}年の審査員${latest.judges.length}人と、M-1の決勝に出場した経験のある審査員もまとめました。`

const meta = {
  href: HREF,
  title: TITLE,
  description: DESCRIPTION,
  published: "2026-12-24",
}
export const metadata = featureMetadata(meta)

const css = `
.mj { width: 100%; border-collapse: collapse; font-size: .9rem; }
.mj th, .mj td { padding: .5rem .35rem; border-bottom: 1px solid var(--line); text-align: left; vertical-align: top; line-height: 1.8; }
.mj thead th { white-space: nowrap; }
.mj sup { color: var(--accent-text); font-weight: bold; }
`

const Page = () => (
  <FeatureShell
    meta={meta}
    label="M-1歴代審査員"
    lead={`M-1グランプリの決勝で審査員を務めた${counts.length}人を、年ごとの顔ぶれと担当した回数でまとめました。`}
    points={[
      `担当回数が最も多いのは${leaders(counts)}の${counts[0].value}回`,
      `${LATEST}年の審査員は${latest.judges.map((j) => j.name).join("、")}の${latest.judges.length}人`,
      `M-1の優勝経験がある審査員は${winners.map((w) => w.name).join("、")}の${winners.length}人`,
    ]}
    toc={[
      ["latest", `${LATEST}年の審査員`],
      ["years", "年ごとの一覧"],
      ["counts", "担当回数ランキング"],
      ["former", "決勝経験のある審査員"],
    ]}
    extraCss={css}
  >
    <Section id="latest" title={`M-1グランプリ${LATEST}の審査員`}>
      <p>
        {LATEST}年の決勝は{latest.judges.length}
        人が審査しました。全員が前年からの続投です。
      </p>
      <ul>
        {latest.judges.map((j) => (
          <li key={j.name}>
            {j.id ? (
              <Link href={entityHref({ id: j.id })!}>{j.name}</Link>
            ) : (
              j.name
            )}
            {label(j.name) && `（${label(j.name)}）`}{" "}
            <small className="pf-muted">
              {counts.find((c) => c.name === j.name)!.value}回目
            </small>
          </li>
        ))}
      </ul>
    </Section>

    <Section id="years" title="歴代審査員の一覧（年別）">
      <p>
        新しい年から並べています。「初」は、その年に初めて審査員を務めた人です。2011〜2014年は開催がありません。
      </p>
      <table className="mj">
        <thead>
          <tr>
            <th>年</th>
            <th>審査員</th>
            <th>優勝</th>
          </tr>
        </thead>
        <tbody>
          {editions.map((e) => (
            <tr key={e.year}>
              <th scope="row">
                <Link href={`/races/m1/${e.year}/`}>{e.year}</Link>
              </th>
              <td>
                {e.judges.map((j, i) => (
                  <Fragment key={j.name}>
                    {i > 0 && "、"}
                    {j.id ? (
                      <Link href={entityHref({ id: j.id })!}>{j.name}</Link>
                    ) : (
                      j.name
                    )}
                    {/* 第1回は全員が初めてなので付けない */}
                    {j.first && e.year > 2001 && <sup>初</sup>}
                  </Fragment>
                ))}
              </td>
              <td>
                {e.champion && (
                  <Link href={entityHref({ id: e.champion })!}>
                    {graph.nodes.get(e.champion)?.label}
                  </Link>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Section>

    <InArticleAd />

    <Section id="counts" title="審査員の担当回数ランキング" rows={counts}>
      <p>名前の下は、現在のコンビと担当した年です。</p>
    </Section>

    <Section id="former" title="M-1の決勝に出場した経験のある審査員">
      <p>
        出場者として決勝に進み、のちに審査員になったのは{former.length}
        人です。優勝経験者を先に並べています。
      </p>
      <ul>
        {former.map((f) => (
          <li key={f.name}>
            <Link href={entityHref({ id: f.id })!}>{f.name}</Link>{" "}
            <small className="pf-muted">
              最高成績: {f.best} / 決勝進出{f.finals}回 / 審査員{f.value}回
            </small>
          </li>
        ))}
      </ul>
    </Section>

    <section>
      <h2>審査員の人数と出典</h2>
      <ul className="pf-small">
        <li>
          人数は2001〜2010年と2017〜2023年が7人、2016年が5人、2015年と2024年以降が9人です。2001年は特別審査員7人のほかに、一般審査員も採点に加わりました。
        </li>
        <li>
          敗者復活戦や予選の審査員は含みません。2001〜2010年の島田紳助は、審査委員長と大会実行委員長を兼ねていました（2004年は出演していません）。
        </li>
        <li>
          出典は
          <a
            href="https://ja.wikipedia.org/wiki/M-1%E3%82%B0%E3%83%A9%E3%83%B3%E3%83%97%E3%83%AA"
            rel="noopener noreferrer"
          >
            Wikipedia「M-1グランプリ」
          </a>
          です。2025年は
          <a
            href="https://www.oricon.co.jp/news/2424836/full/"
            rel="noopener noreferrer"
          >
            ORICON NEWS
          </a>
          、2026年は
          <a
            href="https://www.tvlife.jp/variety/822352"
            rel="noopener noreferrer"
          >
            TV LIFE web
          </a>
          の報道とも照合しました。
        </li>
      </ul>
    </section>
    <Related
      links={[
        ["/tokushu/m1-2026/", "M-1グランプリ2026 結果"],
        ["/races/m1/", "M-1グランプリの歴代決勝"],
        ["/tokushu/m1-last-year/", "M-1のラストイヤー"],
        ["/ranking/finals/", "決勝進出回数ランキング"],
      ]}
    />
  </FeatureShell>
)

export default Page
