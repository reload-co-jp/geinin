import Link from "next/link"
import { css, Section } from "@/app/tokushu/shared"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { InArticleAd } from "@/components/in-article-ad"
import { JsonLd } from "@/components/json-ld"
import { smallRaces, type SmallRaceKind } from "@/data/small-races"
import {
  byKind,
  HREF,
  latest,
  RESULTS_HREF,
  stepped,
  TITLE,
  winnerHref,
  YEAR,
} from "./model"
import { Winners } from "./parts"

const SITE = "https://geinin.reload.co.jp"
const PUBLISHED = "2026-12-23"
const HEADING = TITLE.split("｜")[0]
const DESCRIPTION = `M-1やキングオブコントの陰で開かれている、お笑いの小さな賞レース${smallRaces.length}大会を紹介。「水曜日のダウンタウン」の30-1グランプリ、「ガキ使」の山-1グランプリ、粗品のツッコミマン、1回限りの賞金1億円大会など、見どころと優勝者をまとめました。`

const raceCss = `
.sm { list-style: none; padding: 0; margin: .75rem 0; display: grid; }
.sm li { padding: .75rem .25rem; border-bottom: 1px solid var(--line); overflow-wrap: anywhere; }
.sm p { margin: .25rem 0; }
.sm small { display: block; color: var(--muted); font-size: .8rem; }
.sm-step { width: 100%; border-collapse: collapse; font-size: .9rem; }
.sm-step th, .sm-step td { padding: .4rem .35rem; border-bottom: 1px solid var(--line); text-align: left; min-width: 7rem; }
.sm-step small { display: block; color: var(--muted); }
`

const INTRO: Record<SmallRaceKind, string> = {
  program:
    "バラエティ番組の一企画として始まり、毎年の恒例になった大会です。持ち時間を30秒に縮めたり、審査員を一般の人だけにしたりと、大きな大会ではできないルールが、普段と違う勝者を生みます。",
  comedian:
    "芸人自身が「この力を競わせたい」と考えて作った大会です。ツッコミや大喜利など、漫才やコントの大会では測りにくい技術に光を当てています。このほか、山-1グランプリは月亭方正が審査を、「座王」は千原ジュニアが企画の考案を担っています。",
  oneoff:
    "1回で終わった大会と、2024年以降に始まった大会です。2026年はお金、漫談、王者の推薦と、テーマや条件を絞った大会が相次いで生まれました。",
  newcomer:
    "出場できる芸歴、所属事務所、ネタのジャンルを絞った大会です。全国放送の決勝に進む前の芸人が、最初のタイトルをつかむ場にもなっています。",
}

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

const Page = () => (
  <article className="page sfa">
    <style>{css + raceCss}</style>
    <Breadcrumbs
      items={[
        ["トップ", "/"],
        ["賞レース", "/races/"],
        ["小さな賞レース特集", HREF],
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
      お笑いの賞レースは、M-1グランプリやキングオブコントだけではありません。30秒のネタを競う大会、替え歌の大会、いちばんスベった芸人を決める大会まで、番組の企画や芸人の発案から数多くの大会が生まれています。この記事では
      {smallRaces.length}の大会を4つに分けて紹介します。
    </p>
    <p>
      <Link href={RESULTS_HREF}>
        <b>歴代優勝者は「小さな賞レースの結果まとめ」へ →</b>
      </Link>
    </p>
    <ul className="nd-chips">
      {[
        ...byKind.map((k) => [k.kind, k.title]),
        ["step", "大きな大会の王者になった芸人"],
        ["next", "これからの大会"],
      ].map(([id, label]) => (
        <li key={id}>
          <a className="chip" href={`#${id}`}>
            {label}
          </a>
        </li>
      ))}
    </ul>

    <Section id="latest" title={`${YEAR}年の優勝者`}>
      <ul>
        {latest.map(({ race, edition }) => (
          <li key={race.id}>
            {race.name}:{" "}
            <b>
              <Winners edition={edition} />
            </b>
          </li>
        ))}
      </ul>
    </Section>

    {byKind.map((k, i) => (
      <div key={k.kind}>
        {i % 2 === 1 && <InArticleAd />}
        <Section id={k.kind} title={k.title}>
          <p>{INTRO[k.kind]}</p>
          <ul className="sm">
            {k.races.map((r) => (
              <li key={r.id}>
                <b>{r.name}</b>
                <small>
                  {r.host}／{r.status}
                </small>
                <p>{r.about}</p>
                <p>
                  <span className="sticker">
                    {r.editions.at(-1)!.label} 優勝
                  </span>{" "}
                  <Winners edition={r.editions.at(-1)!} />{" "}
                  <Link className="pf-small" href={`${RESULTS_HREF}#${r.id}`}>
                    歴代の結果 →
                  </Link>
                </p>
              </li>
            ))}
          </ul>
        </Section>
      </div>
    ))}

    <InArticleAd />

    <Section id="step" title="小さな大会のあと、大きな大会の王者になった芸人">
      <p>
        小さな大会で優勝した翌年以降に、当サイトに結果を登録している主要な大会でも優勝した例は、個人とコンビを別に数えて
        {stepped.length}
        件あります。街裏ぴんくは、R-1に出られない芸人のためのBe-1グランプリを2022年に制し、芸歴制限がなくなった2024年のR-1グランプリで優勝しました。
      </p>
      <div className="sfa-scroll">
        <table className="sm-step">
          <thead>
            <tr>
              <th>名前</th>
              <th>小さな大会の初優勝</th>
              <th>その後の優勝</th>
            </tr>
          </thead>
          <tbody>
            {stepped.map((s) => (
              <tr key={s.name}>
                <td>
                  <Link href={winnerHref(s.name)!}>{s.name}</Link>
                </td>
                <td>
                  <Link href={`${RESULTS_HREF}#${s.race.id}`}>
                    {s.race.name}
                  </Link>
                  （{s.year}年）
                </td>
                <td>
                  <Link href={s.bigHref}>{s.big}</Link>
                  {s.as && <small>{s.as}として</small>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="pf-small">
        その後の優勝は、いちばん早いものを1つ載せています。同じ年の優勝は前後を確認していないため含めていません。
      </p>
    </Section>

    <Section id="next" title="これからの大会（2026年12月23日時点）">
      <ul>
        <li>
          <b>オールザッツ漫才2026</b>:
          12月29日（火）0時40分から毎日放送で生放送予定。30組の若手による「キングオブ1分間ネタバトル」のほか、「キングオブハダカ芸」などの企画もあります
        </li>
        <li>
          <b>ツッコミスター 大晦日年またぎSP</b>:
          12月31日（木）にフジテレビ系で放送予定
        </li>
        <li>
          <b>おもしろ荘2027</b>:
          12月31日（木）23時45分から日本テレビ系で放送予定（
          <Link href="/tokushu/omoshiroso-2027/">出演者と優勝予想</Link>）
        </li>
        <li>
          <b>第7回バカ爆杯</b>: プロダクション人力舎の若手ライブで予選を開催中
        </li>
      </ul>
    </Section>

    <section>
      <h2>出典と補足</h2>
      <ul className="pf-small">
        <li>
          大会ごとの出典は
          <Link href={RESULTS_HREF}>小さな賞レースの結果まとめ</Link>
          に載せています。番組企画の一部は公式の結果一覧が見つからず、放送内容をまとめた記事やWikipediaによります。
        </li>
        <li>
          「小さな賞レース」は、当サイトで独自にまとめた呼び方です。大会の格や面白さの優劣を示すものではありません。
        </li>
      </ul>
    </section>

    <section>
      <h2>関連ページ</h2>
      <ul className="nd-chips">
        {[
          [RESULTS_HREF, "小さな賞レースの結果まとめ"],
          ["/races/", "賞レース一覧"],
          ["/ranking/", "賞レースのランキング"],
          ["/tokushu/no-finals/", "決勝未進出の実力者"],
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
