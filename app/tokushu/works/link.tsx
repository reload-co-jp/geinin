import Link from "next/link"
import { FC } from "react"
import { hrefOf, KINDS, kindsOf, titles } from "./model"

// 曲・映画・ドラマの記事への入口。nodeId を渡すと、その芸人・組が載っている記事だけ出す
export const WorksLinks: FC<{ nodeId?: string }> = ({ nodeId }) => {
  const kinds = nodeId ? kindsOf(nodeId) : KINDS
  if (!kinds.length) return null
  const links = kinds.map((k) => (
    <p key={k}>
      <span className="sticker" data-tone="red">
        特集
      </span>{" "}
      <Link href={hrefOf(k)}>{titles[k]}</Link>
    </p>
  ))
  return nodeId ? <div className="page">{links}</div> : links
}
