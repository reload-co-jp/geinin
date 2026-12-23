import Link from "next/link"
import { FC } from "react"
import { acts } from "./data"
import { HREF, TITLE } from "./model"

// おもしろ荘2027の記事への入口。nodeId を渡すと、出演者のときだけ出す
export const OmoshirosoLink: FC<{ nodeId?: string }> = ({ nodeId }) => {
  if (nodeId && !acts.some((a) => a.nodeId === nodeId)) return null
  const link = (
    <p>
      <span className="sticker" data-tone="red">
        特集
      </span>{" "}
      <Link href={HREF}>{TITLE}</Link>
    </p>
  )
  return nodeId ? <div className="page">{link}</div> : link
}
