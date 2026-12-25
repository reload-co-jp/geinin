"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { FC } from "react"
import { TOKUSHU_HREF } from "@/lib/nav"
import { pickMore, type MoreItem } from "./pick-more"

// 特集記事の末尾に出す、ほかの特集へのリンク。表示中の記事は URL で見分ける
export const MoreFeatures: FC<{ items: MoreItem[] }> = ({ items }) => {
  const picked = pickMore(items, usePathname())
  return (
    picked.length > 0 && (
      <aside className="page" style={{ marginTop: "2rem" }}>
        <h2 className="section-title">ほかの特集記事</h2>
        <ul>
          {picked.map((x) => (
            <li key={x.href}>
              <Link href={x.href} prefetch={false}>
                {x.title}
              </Link>
            </li>
          ))}
        </ul>
        <p className="nd-more">
          <Link href={TOKUSHU_HREF}>特集記事をすべて見る →</Link>
        </p>
      </aside>
    )
  )
}
