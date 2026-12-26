import { Fragment, ReactNode } from "react"
import { InArticleAd } from "@/components/in-article-ad"
import { adSplit } from "@/lib/ad-split"

// 長い一覧をおよそ size 件ごとに分け、間に記事内広告を挟む。短ければ広告は出さない
export const AdSplit = <T,>({
  items,
  size,
  children,
}: {
  items: T[]
  size: number
  children: (part: T[]) => ReactNode
}) =>
  adSplit(items, size).map((part, i) => (
    <Fragment key={i}>
      {i > 0 && (
        // 続きの一覧のリンクと広告がくっつかないようにする
        <div style={{ marginBottom: "1.5rem" }}>
          <InArticleAd />
        </div>
      )}
      {children(part)}
    </Fragment>
  ))
