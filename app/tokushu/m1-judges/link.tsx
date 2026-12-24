import Link from "next/link"
import { FC } from "react"
import { judgeIds } from "./data"
import { counts, HREF, TITLE } from "./model"

// 歴代審査員の記事への入口。nodeId を渡すと、審査員を務めた芸人だけに回数を添えて出す
export const M1JudgesLink: FC<{ nodeId?: string }> = ({ nodeId }) => {
  const own = nodeId ? counts.find((c) => c.id === nodeId) : null
  if (nodeId && (!own || !Object.values(judgeIds).includes(nodeId))) return null
  const link = (
    <p>
      <span className="sticker" data-tone="red">
        特集
      </span>{" "}
      <Link href={HREF}>{TITLE}</Link>
      {own && <small> 審査員を{own.value}回担当</small>}
    </p>
  )
  return nodeId ? <div className="page">{link}</div> : link
}
