import Link from "next/link"
import { FC } from "react"
import { feature } from "./data"

const covered = new Set(
  feature.sections.flatMap((s) => s.entries.flatMap((e) => e.who))
)

// 記事で紹介した芸人・組の詳細ページから記事への入口
export const YoutubeFeatureLink: FC<{ nodeId: string }> = ({ nodeId }) =>
  covered.has(nodeId) && (
    <div className="page">
      <p>
        <span className="sticker" data-tone="red">
          特集
        </span>{" "}
        <Link href={feature.href}>{feature.title}</Link>
      </p>
    </div>
  )
