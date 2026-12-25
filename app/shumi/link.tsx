import Link from "next/link"
import { FC } from "react"
import { topicHref } from "./model"
import { Reasons, reasonCss } from "./reason-list"
import type { reasonsOf } from "./reasons"

const css = `
.shumi-mine { list-style: none; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 17rem), 1fr)); gap: .6rem 1rem; }
`

// 芸人ページの「趣味・特技」の節。同じ趣味・特技の芸人一覧への入口に、載せている理由を添える
export const ShumiLinks: FC<{ reasons: ReturnType<typeof reasonsOf> }> = ({
  reasons,
}) => (
  <>
    <style>{css + reasonCss}</style>
    <ul className="shumi-mine">
      {reasons.map(({ topic: t, member, tv, notes }) => (
        <li key={t.slug}>
          <Link href={topicHref(t.slug)}>{t.label}</Link>{" "}
          <small className="pf-muted">{t.members.length}人</small>
          <Reasons member={member} tv={tv} notes={notes} />
        </li>
      ))}
    </ul>
  </>
)
