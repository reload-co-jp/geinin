import Link from "next/link"
import { FC } from "react"
import { articles, articleTitle } from "./model"

// 大会ごとの準決勝の記事への入口。記事のない大会では何も出さない
export const SemifinalArticleLink: FC<{ race: string }> = ({ race }) => {
  const a = articles.find((x) => x.race === race)
  return a ? (
    <p>
      <span className="sticker" data-tone="red">
        特集
      </span>{" "}
      <Link href={a.href}>{articleTitle(a)}</Link>
    </p>
  ) : null
}
