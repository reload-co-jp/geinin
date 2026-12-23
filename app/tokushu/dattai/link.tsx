import Link from "next/link"
import { HREF, TITLE } from "./model"

// 脱退したメンバーの記事への入口
export const DattaiLink = () => (
  <p>
    <span className="sticker" data-tone="red">
      特集
    </span>{" "}
    <Link href={HREF}>{TITLE}</Link>
  </p>
)
