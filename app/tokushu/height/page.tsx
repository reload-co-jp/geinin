import Link from "next/link"
import { nodeHref } from "@/lib/graph"
import { css, leaders, Section } from "@/app/tokushu/shared"
import { AdSplit } from "@/components/ad-split"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { ChartFigure, CountChart } from "@/components/charts"
import { InArticleAd } from "@/components/in-article-ad"
import { JsonLd } from "@/components/json-ld"
import {
  average,
  byCm,
  distribution,
  evenPairs,
  finalistCount,
  gaps,
  HREF,
  over180,
  pairs,
  short,
  SHORT_TO,
  shortFinalists,
  tall,
  TALL_FROM,
  tallFinalists,
  tallPairs,
  talents,
  TITLE,
} from "./model"

const SITE = "https://geinin.reload.co.jp"
const PUBLISHED = "2026-12-24"
const HEADING = TITLE.split("｜")[0]
const total = talents.length.toLocaleString()
const most = distribution.toSorted((a, b) => b.values[0] - a.values[0])[0]

const DESCRIPTION = `吉本興業の公式プロフィールに載っている芸人${total}人の身長ランキング。最も高いのは${leaders(tall)}の${tall[0].value}cm、最も低いのは${leaders(short)}の${short[0].value}cm。賞レース決勝経験者の順位、コンビの身長差、1cmごとの全員の一覧も掲載。`

export const metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: HREF },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    type: "article",
    url: HREF,
    publishedTime: PUBLISHED,
  },
  twitter: { title: TITLE, description: DESCRIPTION },
}

const localCss = `
.sfa section { scroll-margin-top: 7rem; }
.hgt-cm { display: grid; gap: .9rem; margin: .75rem 0 0; }
.hgt-cm > div { display: grid; grid-template-columns: 4.5rem 1fr; gap: .5rem; padding-bottom: .9rem; border-bottom: 1px solid var(--line); scroll-margin-top: 7rem; }
.hgt-cm dt { font-weight: bold; }
.hgt-cm dt small { display: block; color: var(--muted); font-weight: normal; }
.hgt-cm dd { margin: 0; min-width: 0; font-size: .9rem; line-height: 2; }
.hgt-cm dd a { display: inline-block; margin-right: .9em; }
`

const Page = () => (
  <article className="page sfa">
    <style>{css + localCss}</style>
    <Breadcrumbs
      items={[
        ["トップ", "/"],
        ["特集", "/tokushu/"],
        ["身長ランキング", HREF],
      ]}
    />
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "Article",
        headline: TITLE,
        description: DESCRIPTION,
        datePublished: PUBLISHED,
        mainEntityOfPage: `${SITE}${HREF}`,
        author: { "@type": "Organization", name: "芸人データベース" },
      }}
    />
    <h1 className="page-title">{HEADING}</h1>
    <p className="lead">
      吉本興業の公式プロフィールで身長を公表している芸人{total}
      人を、高い順・低い順に並べました。ほかの事務所の芸人は含みません。
    </p>
    <ul>
      <li>
        最も身長が高いのは<b>{leaders(tall)}</b>の{tall[0].value}cm
      </li>
      <li>
        最も身長が低いのは<b>{leaders(short)}</b>の{short[0].value}cm
      </li>
      <li>
        賞レースの決勝経験者で最も高いのは<b>{leaders(tallFinalists)}</b>の
        {tallFinalists[0].value}cm
      </li>
      <li>
        身長差が最も大きいコンビは<b>{leaders(gaps)}</b>の{gaps[0].value}cm差
      </li>
      <li>
        平均は{average}cm、180cm以上は{over180}人
      </li>
    </ul>
    <ul className="nd-chips">
      {[
        ["tall", "身長が高い芸人"],
        ["short", "身長が低い芸人"],
        ["finalists-tall", "決勝経験者の高い順"],
        ["finalists-short", "決勝経験者の低い順"],
        ["gap", "コンビの身長差"],
        ["tall-pairs", "長身コンビ"],
        ["even", "身長が同じコンビ"],
        ["all", "全員の一覧"],
      ].map(([id, label]) => (
        <li key={id}>
          <a className="chip" href={`#${id}`}>
            {label}
          </a>
        </li>
      ))}
    </ul>

    <Section
      id="tall"
      title={`身長が高い芸人ランキング（${TALL_FROM}cm以上）`}
      rows={tall}
      unit="cm"
    >
      <p>
        {TALL_FROM}cm以上は{tall.length}人です。
      </p>
    </Section>

    <InArticleAd />

    <Section
      id="short"
      title={`身長が低い芸人ランキング（${SHORT_TO}cm以下）`}
      rows={short}
      unit="cm"
    >
      <p>
        {SHORT_TO}cm以下は{short.length}
        人です。吉本新喜劇の座員も含みます。
      </p>
    </Section>

    <InArticleAd />

    <Section
      id="finalists-tall"
      title="賞レース決勝経験者の身長が高い順"
      rows={tallFinalists}
      unit="cm"
    >
      <p>
        M-1グランプリやキングオブコントなど、当サイトに結果のある賞レースの決勝に進んだ
        {finalistCount}人に絞った順位です。
      </p>
    </Section>

    <Section
      id="finalists-short"
      title="賞レース決勝経験者の身長が低い順"
      rows={shortFinalists}
      unit="cm"
    >
      <p>同じ{finalistCount}人を、低い順に並べました。</p>
    </Section>

    <InArticleAd />

    <Section id="gap" title="コンビの身長差ランキング" rows={gaps} unit="cm差">
      <p>
        メンバー2人とも身長を公表している{pairs.length}
        組を、差の大きい順に並べました。
      </p>
    </Section>

    <Section
      id="tall-pairs"
      title="長身コンビランキング（2人の平均）"
      rows={tallPairs}
      unit="cm"
    >
      <p>2人の身長の平均が高いコンビです。</p>
    </Section>

    <section id="even">
      <h2>2人の身長が同じコンビ</h2>
      <p>
        公式プロフィールの身長が2人とも同じコンビは{evenPairs.length}
        組あります。
      </p>
      <ul>
        {evenPairs.map((p) => (
          <li key={p.id}>
            <Link href={nodeHref(p.id)}>{p.name}</Link>（{p.average}cm）
          </li>
        ))}
      </ul>
    </section>

    <section id="distribution">
      <h2>身長の分布</h2>
      <p>
        最も多いのは{most.key}cm台{Number(most.key) % 10 ? "後半" : "前半"}の
        {most.values[0]}人です。
      </p>
      <ChartFigure title="身長ごとの人数（5cmきざみ）">
        <CountChart
          label="身長5cmきざみの芸人の人数"
          unit="人"
          series={["人数"]}
          data={distribution}
          keyLabel={(k) => `${k}〜${Number(k) + 4}cm`}
          tickLabel={(k) => `${k}cm`}
        />
      </ChartFigure>
    </section>

    <InArticleAd />

    <section id="all">
      <h2>身長別の芸人一覧（全{total}人）</h2>
      <p>
        1cmごとに全員を載せています。小数で公表している人は、小数点以下を切り捨てた欄に入れています。
      </p>
      <AdSplit items={byCm} size={12}>
        {(part) => (
          <dl className="hgt-cm">
            {part.map(([cm, ts]) => (
              <div key={cm} id={`cm${cm}`}>
                <dt>
                  {cm}cm<small>{ts.length}人</small>
                </dt>
                <dd>
                  {ts.map((t) => (
                    <Link key={t.id} href={nodeHref(t.id)} prefetch={false}>
                      {t.name}
                      {t.groups.length > 0 && `（${t.groups[0]}）`}
                    </Link>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </AdSplit>
    </section>

    <section>
      <h2>集計の方法と出典</h2>
      <ul className="pf-small">
        <li>
          身長の出典は
          <a href="https://profile.yoshimoto.co.jp/" rel="noopener noreferrer">
            吉本興業の公式プロフィール
          </a>
          です。公表値をそのまま使っており、実測値ではありません。
        </li>
        <li>
          対象は公式プロフィールに身長が載っている芸人・新喜劇座員・落語家です。亡くなった方と引退した方は除いています。
        </li>
        <li>
          コンビのランキングは活動中の2人組が対象で、どちらかの身長が載っていない組は含みません。
        </li>
        <li>
          同じ値は同順位とし、次の順位は同順位の数だけ繰り下げます（1位・2位・2位・4位）。
        </li>
      </ul>
    </section>

    <section>
      <h2>関連ページ</h2>
      <ul className="nd-chips">
        {[
          ["/age/", "年齢別の芸人一覧"],
          ["/from/", "出身地別の芸人一覧"],
          ["/agencies/yoshimoto/", "吉本興業の芸人一覧"],
          ["/ranking/", "賞レースランキング"],
        ].map(([href, label]) => (
          <li key={href}>
            <Link className="chip" href={href}>
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  </article>
)

export default Page
