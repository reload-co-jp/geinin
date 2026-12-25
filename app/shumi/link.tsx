import Link from "next/link"
import { FC } from "react"
import { topicHref } from "./model"
import { Reasons, reasonCss } from "./reason-list"
import { reasonsOf } from "./reasons"

const css = `
.shumi-mine { list-style: none; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 17rem), 1fr)); gap: .6rem 1rem; }
`

// 芸人ページから、同じ趣味・特技の芸人一覧への入口。載せている理由を添える
export const ShumiLinks: FC<{ nodeId: string }> = ({ nodeId }) => {
  const reasons = reasonsOf(nodeId)
  return reasons.length ? (
    <section className="page">
      <style>{css + reasonCss}</style>
      <h2 className="section-title">趣味・特技と関連する芸人一覧</h2>
      <ul className="shumi-mine">
        {reasons.map(({ topic: t, member, tv }) => (
          <li key={t.slug}>
            <Link href={topicHref(t.slug)}>{t.label}</Link>{" "}
            <small className="pf-muted">{t.members.length}人</small>
            <Reasons member={member} tv={tv} />
          </li>
        ))}
      </ul>
    </section>
  ) : null
}
