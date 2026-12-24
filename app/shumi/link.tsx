import Link from "next/link"
import { FC } from "react"
import { topicHref, topicsOf } from "./model"

// 芸人ページから、同じ趣味・特技の芸人一覧への入口
export const ShumiLinks: FC<{ nodeId: string }> = ({ nodeId }) => {
  const topics = topicsOf(nodeId)
  return topics.length ? (
    <section className="page">
      <h2 className="section-title">同じ趣味・特技の芸人</h2>
      <ul className="nd-chips">
        {topics.map((t) => (
          <li key={t.slug}>
            <Link className="chip" href={topicHref(t.slug)}>
              {t.label}
              <small>{t.members.length}人</small>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  ) : null
}
