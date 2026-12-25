import Link from "next/link"
import { FC } from "react"
import { crossSections, type Axis } from "@/app/cross-links"

const css = `
.xl { display: grid; gap: .6rem; margin-top: 1.5rem; }
.xl dl { display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: .6rem 1rem; align-items: baseline; }
.xl dt { color: var(--muted); font-size: .8rem; }
.xl dd { margin: 0; }
@media (max-width: 600px) { .xl dl { grid-template-columns: minmax(0, 1fr); gap: .3rem; } }
`

// 一覧に載っている芸人を、別の切り口の一覧ページへつなぐ節
export const CrossLinks: FC<{
  // 「大阪府出身の芸人」など
  name: string
  ids: Iterable<string>
  exclude?: Axis[]
  min?: number
  // 見出しを変えるとき（人数の少ないコンビなど）は、人数とその説明を出さない
  title?: string
}> = ({ name, ids, exclude, min, title }) => {
  const sections = crossSections(ids, { exclude, min })
  return (
    sections.length > 0 && (
      <section className="xl">
        <style>{css}</style>
        <h2 className="section-title">
          {title ?? `${name}をほかの切り口で見る`}
        </h2>
        <dl>
          {sections.map((s) => (
            <div key={s.axis} style={{ display: "contents" }}>
              <dt>{s.title}</dt>
              <dd>
                <ul className="nd-chips">
                  {s.links.map((l) => (
                    <li key={l.href}>
                      <Link className="chip" href={l.href} prefetch={false}>
                        {l.label}
                        {!title && <small>{l.count.toLocaleString()}人</small>}
                      </Link>
                    </li>
                  ))}
                </ul>
              </dd>
            </div>
          ))}
        </dl>
        {!title && (
          <p className="pf-muted pf-small">
            人数は、{name}のうち当てはまる人の数です。
          </p>
        )}
      </section>
    )
  )
}
