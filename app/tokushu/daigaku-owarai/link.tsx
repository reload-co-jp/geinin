import Link from "next/link"
import { FC } from "react"
import { featured, HREF, TITLE } from "./model"

// 大学生お笑いの記事への入口。記事に載っている人と、その組のときだけ出す
export const DaigakuLink: FC<{ nodeId: string }> = ({ nodeId }) =>
  featured.has(nodeId) ? (
    <div className="page">
      <p>
        <span className="sticker" data-tone="red">
          特集
        </span>{" "}
        <Link href={HREF}>{TITLE}</Link>
      </p>
    </div>
  ) : null
