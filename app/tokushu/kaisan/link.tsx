import Link from "next/link"
import { HREF, TITLE } from "./model"

// 解散したコンビの記事への入口
export const KaisanLink = () => (
  <p>
    <span className="sticker" data-tone="red">
      特集
    </span>{" "}
    <Link href={HREF}>{TITLE}</Link>
  </p>
)
