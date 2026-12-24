import Link from "next/link"
import { FC } from "react"
import { all, HREF, TITLE } from "./model"

// YouTube 登録者数ランキングへの入口
export const YoutubeRankingLink: FC = () => (
  <p>
    <span className="sticker" data-tone="red">
      YouTube
    </span>{" "}
    <Link href={HREF}>{TITLE}</Link>
    <small> 登録者10万人以上の{all.length}チャンネル</small>
  </p>
)
