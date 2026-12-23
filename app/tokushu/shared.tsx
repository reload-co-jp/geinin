// 記録をまとめた特集記事で共用する見た目と部品
import { FC, ReactNode } from "react"
import { entityHref, type RankRow } from "@/app/ranking/shared"
import { css as rankCss, RankTable } from "@/app/ranking/table"

// 1位の名前。同じ値が並べば全組、多すぎるときは3組まで
export const leaders = (rows: RankRow[]) => {
  const xs = rows.filter((r) => r.rank === 1).map((r) => r.name)
  return xs.length > 3
    ? `${xs.slice(0, 3).join("・")}など${xs.length}組`
    : xs.join("・")
}

export const css = `
${rankCss}
.sfa h2 { font-size: 1.15rem; margin: 2rem 0 .5rem; }
.sfa-scroll { overflow-x: auto; }
.sfa-years { width: 100%; border-collapse: collapse; font-size: .9rem; }
.sfa-years th, .sfa-years td { padding: .4rem .35rem; border-bottom: 1px solid var(--line); text-align: right; white-space: nowrap; }
.sfa-years th:last-child, .sfa-years td:last-child { text-align: left; white-space: normal; min-width: 9rem; }
.sfa-years small { color: var(--muted); display: inline-block; }
`

export const Section: FC<{
  id: string
  title: string
  rows?: RankRow[]
  unit?: string
  children: ReactNode
}> = ({ id, title, rows, unit = "回", children }) => (
  <section id={id}>
    <h2>{title}</h2>
    {children}
    {rows && (
      <RankTable
        ranking={{ rows, unit, href: entityHref }}
        limit={rows.length}
      />
    )}
  </section>
)
