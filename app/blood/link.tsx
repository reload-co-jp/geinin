import Link from "next/link"
import { FC } from "react"
import { bloodHref, typeOf } from "./model"

// 芸人ページから、同じ血液型の芸人一覧への入口
export const BloodLink: FC<{ nodeId: string }> = ({ nodeId }) => {
  const t = typeOf(nodeId)
  return t ? (
    <p className="page">
      <Link href={bloodHref(t.slug)}>
        同じ{t.label}の芸人{t.members.length}人を見る →
      </Link>
    </p>
  ) : null
}
