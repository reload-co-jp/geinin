import { FC, ReactNode } from "react"
import {
  LEVELS,
  type Count,
  type RacePoint,
  type RaceSeries,
} from "@/lib/charts"
import { PROGRAM_LIMIT } from "@/lib/programs"

// 静的生成時に SVG で描くグラフ。ホバー（タップ）時の値の表示は CSS だけで行う（app/reset.css の .ch）

const W = 360
const RIGHT = W - 10
// 上端の帯は、選んだ点の値を出す場所として空けておく
const TOP = 32

const r1 = (n: number) => Math.round(n * 10) / 10

export const ChartFigure: FC<{ title: ReactNode; children: ReactNode }> = ({
  title,
  children,
}) => (
  <figure className="ch">
    <figcaption>{title}</figcaption>
    {children}
  </figure>
)

// 重ならない間隔で、最後の目盛りを必ず含めて選ぶ
const tickEvery = (n: number, max: number) => {
  const step = Math.ceil(n / max)
  return (i: number) => (n - 1 - i) % step === 0
}

// 件数の目盛り。0 から最大値を含む切りのよい整数まで、4段以内
const yTicks = (max: number) => {
  const unit = 10 ** Math.floor(Math.log10(Math.max(1, max / 4)))
  const step =
    [1, 2, 5, 10].map((k) => k * unit).find((s) => max / s <= 4) ?? max
  const n = Math.max(1, Math.ceil(max / step))
  return Array.from({ length: n + 1 }, (_, i) => i * step)
}

// 上だけ角を丸めた棒
const bar = (x: number, y: number, w: number, h: number, round: boolean) => {
  const r = round ? Math.min(3, w / 2, h) : 0
  return `M${r1(x)} ${r1(y + h)}V${r1(y + r)}q0 ${-r} ${r} ${-r}H${r1(x + w - r)}q${r} 0 ${r} ${r}V${r1(y + h)}Z`
}

// 年・月ごとの件数。series が2つなら積み上げ（下から順）、line なら折れ線
export const CountChart: FC<{
  label: string
  unit: string
  series: string[]
  data: { key: string; values: number[] }[]
  line?: boolean
  keyLabel?: (key: string) => string
  tickLabel?: (key: string) => string
}> = ({
  label,
  unit,
  series,
  data,
  line,
  keyLabel = (k) => `${k}年`,
  tickLabel = (k) => k,
}) => {
  const H = 170
  const BASE = H - 20
  const LEFT = 30
  const totals = data.map((d) => d.values.reduce((a, b) => a + b, 0))
  const max = Math.max(...totals)
  const ticks = yTicks(max)
  const y = (v: number) => BASE - (v / ticks.at(-1)!) * (BASE - TOP)
  const slot = (RIGHT - LEFT) / data.length
  const x = (i: number) => LEFT + slot * (i + 0.5)
  const width = Math.min(24, Math.max(2, slot - 2))
  const showTick = tickEvery(data.length, 7)
  const peak = totals.lastIndexOf(max)
  return (
    <>
      {series.length > 1 && (
        <p className="ch-legend">
          {series.map((s, i) => (
            <span key={s}>
              <i className={`ch-s${i}`} />
              {s}
            </span>
          ))}
        </p>
      )}
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
        {ticks.map((t) => (
          <g key={t}>
            <path className="ch-line" d={`M${LEFT} ${r1(y(t))}H${RIGHT}`} />
            <text x={LEFT - 5} y={r1(y(t) + 3.5)} textAnchor="end">
              {t.toLocaleString()}
            </text>
          </g>
        ))}
        {line && (
          <polyline
            className="ch-path"
            points={totals.map((v, i) => `${r1(x(i))},${r1(y(v))}`).join(" ")}
          />
        )}
        <text
          className="ch-peak"
          x={r1(x(peak))}
          y={r1(y(max) - (line ? 7 : 4))}
          textAnchor="middle"
        >
          {max.toLocaleString()}
        </text>
        {data.map((d, i) => {
          const last = d.values.findLastIndex((v) => v > 0)
          return (
            <g key={d.key} className="ch-hit">
              <rect
                x={r1(LEFT + slot * i)}
                y={TOP}
                width={r1(slot)}
                height={H - TOP}
              />
              {line ? (
                <circle
                  className={i === data.length - 1 ? "ch-end" : undefined}
                  cx={r1(x(i))}
                  cy={r1(y(totals[i]))}
                  r={4}
                />
              ) : (
                d.values.map((v, s) => {
                  if (!v) return null
                  const below = d.values.slice(0, s).reduce((a, b) => a + b, 0)
                  // 積み上げの境目は背景色のすき間で分ける
                  const gap = below ? 2 : 0
                  const h = y(below) - y(below + v) - gap
                  return (
                    <path
                      key={s}
                      className={`ch-s${s}`}
                      d={bar(
                        x(i) - width / 2,
                        y(below + v),
                        width,
                        Math.max(1, h),
                        s === last
                      )}
                    />
                  )
                })
              )}
              {showTick(i) && (
                <text x={r1(x(i))} y={H - 5} textAnchor="middle">
                  {tickLabel(d.key)}
                </text>
              )}
              <text className="ch-tip" x={RIGHT} y={12} textAnchor="end">
                {keyLabel(d.key)}{" "}
                {series.length > 1
                  ? series
                      .map((s, k) => `${s} ${d.values[k]}${unit}`)
                      .join("・")
                  : `${totals[i].toLocaleString()}${unit}`}
              </text>
            </g>
          )
        })}
      </svg>
      <details className="ch-table">
        <summary>数値を表で見る</summary>
        <table>
          <thead>
            <tr>
              <th scope="col">時期</th>
              {series.map((s) => (
                <th key={s} scope="col">
                  {s}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.key}>
                <th scope="row">{keyLabel(d.key)}</th>
                {d.values.map((v, i) => (
                  <td key={i}>
                    {v.toLocaleString()}
                    {unit}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </>
  )
}

// 項目ごとの横棒。値をすべて文字でも出すので、表は付けない
export const BarList: FC<{ items: [string, number][]; unit: string }> = ({
  items,
  unit,
}) => {
  const max = Math.max(...items.map(([, n]) => n))
  return (
    <ul className="ch-bars">
      {items.map(([name, n]) => (
        <li key={name}>
          <span>{name}</span>
          <span className="ch-track">
            <i style={{ width: `${r1((n / max) * 100)}%` }} />
            <b>
              {n.toLocaleString()}
              {unit}
            </b>
          </span>
        </li>
      ))}
    </ul>
  )
}

const ROW = 17

// 大会ごとに1枚の折れ線。横軸の年は全大会でそろえる
export const RaceChart: FC<{ name: string; series: RaceSeries[] }> = ({
  name,
  series,
}) => {
  const LEFT = 56
  const all = series.flatMap((s) => s.runs.flat().map((p) => p.year))
  const from = Math.min(...all)
  const years = Array.from(
    { length: Math.max(...all) - from + 1 },
    (_, i) => from + i
  )
  const slot = (RIGHT - LEFT) / years.length
  const x = (year: number) => LEFT + slot * (year - from + 0.5)
  const showTick = tickEvery(years.length, 6)
  return (
    <>
      {series.map(({ competition, runs }) => {
        const points = runs.flat()
        const low = Math.min(...points.map((p) => p.level))
        const levels = LEVELS.slice(low)
        const base = TOP + ROW * (levels.length - 1)
        const height = base + 28
        const y = (p: RacePoint) => base - ROW * (p.level - low)
        return (
          <ChartFigure key={competition} title={competition}>
            <svg
              viewBox={`0 0 ${W} ${height}`}
              role="img"
              aria-label={`${name}の${competition}の成績の推移。${points
                .map((p) => `${p.year}年 ${p.label}`)
                .join("、")}`}
            >
              {levels.map((l, i) => (
                <g key={l}>
                  <path
                    className="ch-line"
                    d={`M${LEFT} ${base - ROW * i}H${RIGHT}`}
                  />
                  <text x={LEFT - 6} y={base - ROW * i + 3.5} textAnchor="end">
                    {l}
                  </text>
                </g>
              ))}
              {years.map(
                (year, i) =>
                  showTick(i) && (
                    <text
                      key={year}
                      x={r1(x(year))}
                      y={height - 5}
                      textAnchor="middle"
                    >
                      {year}
                    </text>
                  )
              )}
              {runs.map(
                (run) =>
                  run.length > 1 && (
                    <polyline
                      key={run[0].year}
                      className="ch-path"
                      points={run
                        .map((p) => `${r1(x(p.year))},${y(p)}`)
                        .join(" ")}
                    />
                  )
              )}
              {points.map((p) => (
                <g key={p.year} className="ch-hit">
                  <rect
                    x={r1(x(p.year) - slot / 2)}
                    y={TOP - 8}
                    width={r1(slot)}
                    height={height - TOP + 8}
                  />
                  <circle
                    className={
                      p.level === LEVELS.length - 1 ? "ch-win" : "ch-end"
                    }
                    cx={r1(x(p.year))}
                    cy={y(p)}
                    r={4}
                  />
                  <text className="ch-tip" x={RIGHT} y={12} textAnchor="end">
                    {p.year}年 {p.label}
                    {p.via && `（${p.via}）`}
                  </text>
                </g>
              ))}
            </svg>
          </ChartFigure>
        )
      })}
      <p className="pf-muted pf-small">
        各年に進んだ最も先の段階です。記録の無い開催をはさむ年は線で結んでいません。1回戦〜準々決勝の記録があるのはM-1グランプリだけです。
      </p>
    </>
  )
}

const monthLabel = (key: string) =>
  `${key.slice(0, 4)}年${Number(key.slice(5))}月`

export const MediaCharts: FC<{
  name: string
  tv: {
    years: Count[]
    dated: number
    total: number
    fetchedAt: string
  } | null
  news: Count[]
}> = ({ name, tv, news }) => (
  <>
    {tv && (
      <>
        <ChartFigure title="テレビ出演番組数（年別）">
          <CountChart
            label={`${name}の年ごとのテレビ出演番組数`}
            unit="本"
            series={["出演番組"]}
            data={tv.years.map((y) => ({ key: y.key, values: [y.count] }))}
          />
        </ChartFigure>
        <p className="pf-muted pf-small">
          Wikipedia（{tv.fetchedAt}
          取得、出典未照合）に記載の番組{tv.total}件のうち、放送時期の分かる
          {tv.dated}件を集計。{tv.fetchedAt.slice(0, 4)}年は途中までの数です。
          {tv.total >= PROGRAM_LIMIT &&
            `番組の登録は${PROGRAM_LIMIT}件までで、終了した番組は一部だけです。`}
        </p>
      </>
    )}
    {news.length > 0 && (
      <>
        <ChartFigure title="関連ニュースの件数（月別）">
          <CountChart
            label={`${name}の月ごとの関連ニュース件数`}
            unit="件"
            series={["記事"]}
            data={news.map((m) => ({ key: m.key, values: [m.count] }))}
            keyLabel={monthLabel}
            tickLabel={(k) => `${Number(k.slice(5))}月`}
          />
        </ChartFigure>
        <p className="pf-muted pf-small">
          Google
          Newsから取得した記事のうち、見出しから本人の記事と判断できたものだけを数えています。
          {monthLabel(news.at(-1)!.key)}は途中までの数です。
        </p>
      </>
    )}
  </>
)
