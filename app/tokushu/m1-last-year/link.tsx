import Link from "next/link"
import { FC } from "react"
import { actOf, HREF, LAST, TITLE } from "./model"

// M-1 のラストイヤーの記事への入口。nodeId を渡すと、記事に載っている組だけに出す
export const LastYearLink: FC<{ nodeId?: string }> = ({ nodeId }) => {
  const act = nodeId ? actOf(nodeId) : null
  if (nodeId && !act) return null
  const link = (
    <p>
      <span className="sticker" data-tone="red">
        特集
      </span>{" "}
      <Link href={HREF}>{TITLE}</Link>
      {act && (
        <small>
          {" "}
          {act.name}のM-1ラストイヤーは{act.lastYear}年
          {act.lastYear > LAST && "の見込み"}
        </small>
      )}
    </p>
  )
  return nodeId ? <div className="page">{link}</div> : link
}
