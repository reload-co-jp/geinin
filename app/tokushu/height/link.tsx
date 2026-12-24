import Link from "next/link"
import { FC } from "react"
import { HREF, placeOf, talents, TITLE } from "./model"

// 身長ランキングの記事への入口。nodeId を渡すと、身長の載っている芸人だけに順位を添えて出す
export const HeightLink: FC<{ nodeId?: string }> = ({ nodeId }) => {
  const own = nodeId ? placeOf(nodeId) : null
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
          身長{own.height}cmは、身長を公表している吉本の芸人
          {talents.length.toLocaleString()}人のうち{own.order}で{own.place}位
        </small>
      )}
    </p>
  )
  return nodeId ? <div className="page">{link}</div> : link
}
