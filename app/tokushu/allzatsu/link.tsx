import Link from "next/link"
import { FC } from "react"
import { featured, HREF, TITLE } from "./model"

// オールザッツ漫才の記事への入口。優勝・準優勝か2026年の出場者のときだけ出す
export const AllzatsuLink: FC<{ nodeId: string }> = ({ nodeId }) =>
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
