import Link from "next/link"
import { FC } from "react"
import { HREF, TITLE } from "./model"

// R-1グランプリ2027 の記事への入口
export const R1Link: FC = () => (
  <p>
    <span className="sticker" data-tone="red">
      特集
    </span>{" "}
    <Link href={HREF}>{TITLE}</Link>
  </p>
)
