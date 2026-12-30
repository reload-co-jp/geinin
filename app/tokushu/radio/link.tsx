import Link from "next/link"
import { FC } from "react"
import { featured, HREF, TITLE } from "./model"

// ラジオ番組の記事への入口。担当番組が載っている人と組のときだけ出す
export const RadioLink: FC<{ nodeId: string }> = ({ nodeId }) =>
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
