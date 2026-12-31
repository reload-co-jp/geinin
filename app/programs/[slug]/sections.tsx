import Link from "next/link"
import type { ComponentProps } from "react"
import { comedianOf, episodes, fetchedAt } from "@/app/programs/latest/model"
import { ChartFigure, CountChart } from "@/components/charts"
import type { Profile } from "@/components/profile"
import { yearsOfProgram } from "@/lib/charts"
import {
  edgeIndex,
  graph,
  isThin,
  programFactsOf,
  programInfoFetchedAt,
  programsFetchedAt,
  programsOf,
  resultsOf,
} from "@/lib/db"
import { nodeHref, raceSlugs } from "@/lib/graph"
import { compareResults, resultLabel } from "@/lib/race-stats"

// 番組ページだけの節（放送時期・番組記事の出演者・出演芸人の集計・最近の放送回）。
// どれも材料のある番組にだけ出す

type Section = NonNullable<ComponentProps<typeof Profile>["extra"]>[number]

const Source = ({ page }: { page: string }) => (
  <p className="pf-muted pf-small">
    <a
      href={`https://ja.wikipedia.org/wiki/${encodeURIComponent(page)}`}
      target="_blank"
      rel="noopener noreferrer"
    >
      Wikipedia「{page}」
    </a>
    の基礎情報（{programInfoFetchedAt}取得・出典未照合）より
  </p>
)

// 番組記事の名前 → 登録のある芸人。アナウンサーや俳優と同じ名前の芸人へ送らないよう、
// この番組への出演が芸人側にも書かれているか、情報の十分にある芸人だけをリンクする
const linkOf = (name: string, cast: Set<string>) => {
  const id = comedianOf(name)
  return id && (cast.has(id) || !isThin(id)) ? id : null
}

const Names = ({ names, cast }: { names: string[]; cast: Set<string> }) =>
  names.map((name, i) => {
    const id = linkOf(name, cast)
    return (
      <span key={name}>
        {i > 0 && "、"}
        {id ? <Link href={nodeHref(id)}>{name}</Link> : name}
      </span>
    )
  })

const RECORDS_SHOWN = 12
const EPISODES_SHOWN = 8
// 年別の出演組数のグラフを出すのに必要な、出演時期の分かる組の数
const MIN_DATED = 5

export const programSections = (nodeId: string): Section[] => {
  const facts = programFactsOf(nodeId)
  const title = graph.nodes.get(nodeId)!.label
  const castIds = [
    ...new Set((edgeIndex.get(nodeId) ?? []).map((e) => e.source)),
  ]
  const cast = new Set(castIds)
  const sections: Section[] = []

  const people = facts
    ? ([
        ["司会", facts.hosts],
        ["出演者", facts.cast],
        ["ナレーター", facts.narrators],
      ].filter(([, names]) => names.length) as [string, string[]][])
    : []
  if (facts && people.length)
    sections.push({
      title: "司会・レギュラー出演者",
      id: "regulars",
      position: "top",
      body: (
        <>
          <dl className="pf-facts">
            {people.map(([label, names]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>
                  <Names names={names} cast={cast} />
                </dd>
              </div>
            ))}
          </dl>
          <Source page={facts.page} />
        </>
      ),
    })

  if (facts && facts.runs.some((r) => r.time || r.label))
    sections.push({
      title: "放送時期と放送時間",
      id: "runs",
      position: "top",
      body: (
        <>
          <ul className="pf-list">
            {facts.runs.map((r, i) => (
              <li key={i}>
                {r.label && <strong>{r.label} </strong>}
                {r.period}
                <span className="pf-muted pf-small">
                  {r.time && ` ${r.time}`}
                  {r.count &&
                    ` 全${r.count}${/[回話]/.test(r.count) ? "" : "回"}`.replace(
                      "全全",
                      "全"
                    )}
                </span>
              </li>
            ))}
          </ul>
          <Source page={facts.page} />
        </>
      ),
    })

  const recent = episodes
    .filter((e) => e.programHref === nodeHref(nodeId))
    .toSorted((a, b) => b.date.localeCompare(a.date))
    .slice(0, EPISODES_SHOWN)
  if (recent.length)
    sections.push({
      title: "最近・これからの放送回に出演する芸人",
      id: "episodes",
      position: "top",
      body: (
        <>
          <ul className="pf-list">
            {recent.map((e) => (
              <li key={e.url}>
                <a href={e.url} target="_blank" rel="noopener noreferrer">
                  {Number(e.date.slice(5, 7))}月{Number(e.date.slice(8))}日
                  {e.subtitle && ` ${e.subtitle}`}
                </a>
                <br />
                {e.comedians.map((c, i) => (
                  <span key={c.id}>
                    {i > 0 && "、"}
                    <Link href={c.href}>{c.name}</Link>
                  </span>
                ))}
              </li>
            ))}
          </ul>
          <p className="pf-muted pf-small">
            WEBザテレビジョン（{fetchedAt}時点）より。
            <Link href="/programs/latest/">ほかの番組の出演芸人を見る →</Link>
          </p>
        </>
      ),
    })

  // 出演者ごとの注記にある時期から、その年に出演した組を数える
  const until = Number(programsFetchedAt.slice(0, 4))
  const dated = castIds
    .map((id) => programsOf(id).find((p) => p.title === title))
    .map((p) => (p ? yearsOfProgram(p, until) : []))
    .filter((ys) => ys.length)
  const all = dated.flat()
  const from = Math.min(...all)
  const to = Math.max(...all)
  if (dated.length >= MIN_DATED && to - from >= 2)
    sections.push({
      title: "年別の出演芸人数",
      id: "years",
      position: "bottom",
      body: (
        <>
          <ChartFigure title="出演が記載されている芸人・コンビ（年別）">
            <CountChart
              label={`${title}に出演した芸人・コンビの年ごとの組数`}
              unit="組"
              series={["出演"]}
              data={Array.from({ length: to - from + 1 }, (_, i) => ({
                key: String(from + i),
                values: [all.filter((y) => y === from + i).length],
              }))}
            />
          </ChartFigure>
          <p className="pf-muted pf-small">
            出演する{castIds.length}組のうち、Wikipedia（{programsFetchedAt}
            取得・出典未照合）に出演時期の記載がある{dated.length}組を集計。
          </p>
        </>
      ),
    })

  const records = castIds
    .flatMap((id) => {
      const best = resultsOf(id)
        .filter((r) => r.stage === "決勝" && raceSlugs[r.competition_name])
        .toSorted(compareResults)[0]
      return best ? [{ id, best }] : []
    })
    .toSorted((a, b) => compareResults(a.best, b.best))
  const champions = records.filter((r) => r.best.rank === 1).length
  if (records.length >= 2)
    sections.push({
      title: "賞レースで決勝に進んだ出演芸人",
      id: "records",
      position: "bottom",
      body: (
        <>
          <p className="pf-text">
            出演する{castIds.length}
            組のうち、賞レースの決勝に進んだことがあるのは
            {records.length}組{champions > 0 && `（うち優勝は${champions}組）`}
            。
          </p>
          <ul className="pf-list">
            {records.slice(0, RECORDS_SHOWN).map(({ id, best }) => (
              <li key={id}>
                <Link href={nodeHref(id)}>{graph.nodes.get(id)!.label}</Link>
                <span className="pf-muted pf-small">
                  {" "}
                  {best.competition_name} {best.year}年 {resultLabel(best)}
                </span>
              </li>
            ))}
          </ul>
          {records.length > RECORDS_SHOWN && (
            <p className="pf-muted pf-small">
              ほか{records.length - RECORDS_SHOWN}組。成績の良い順に
              {RECORDS_SHOWN}組を表示。
            </p>
          )}
        </>
      ),
    })

  return sections
}
