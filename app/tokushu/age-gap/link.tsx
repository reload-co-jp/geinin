import Link from "next/link"
import { FC } from "react"
import { HREF, pairOf, TITLE } from "./model"

// 年齢差の記事への入口。nodeId を渡すと、2人の生年月日が分かるコンビだけに差を添えて出す
export const AgeGapLink: FC<{ nodeId?: string }> = ({ nodeId }) => {
  const own = nodeId ? pairOf(nodeId) : null
  if (nodeId && !own) return null
  const link = (
    <p>
      <span className="sticker" data-tone="red">
        特集
      </span>{" "}
      <Link href={HREF}>{TITLE}</Link>
      {own && (
        <small>
          {" "}
          {own.name}の2人は
          {own.days === 0
            ? "生年月日が同じ"
            : own.years === 0
              ? "1歳未満の差"
              : `${own.years}歳差`}
        </small>
      )}
    </p>
  )
  return nodeId ? <div className="page">{link}</div> : link
}
