import Link from "next/link"
import { FC } from "react"
import type { GeiEntry } from "@/lib/gei"
import { geiHref, geiTagBySlug } from "@/lib/gei-tags"

const css = `
.gei-mine { list-style: none; padding: 0; display: grid; gap: .5rem; }
.gei-mine ul { list-style: none; padding: 0; font-size: .8rem; color: var(--muted); }
`

// 詳細ページの「芸の種類」の節。同じ種類の一覧への入口に、付けている根拠を添える
export const GeiReasons: FC<{ entries: GeiEntry[] }> = ({ entries }) => (
  <>
    <style>{css}</style>
    <ul className="gei-mine">
      {entries.map(({ slug, evidence }) => (
        <li key={slug}>
          <Link href={geiHref(slug)}>{geiTagBySlug.get(slug)!.label}</Link>
          <ul>
            {evidence.map((e) => (
              <li key={e.text}>
                {e.url ? (
                  <a href={e.url} target="_blank" rel="noopener noreferrer">
                    {e.text}
                  </a>
                ) : (
                  e.text
                )}
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  </>
)
