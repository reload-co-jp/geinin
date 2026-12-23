import Link from "next/link"
import { FC, Fragment } from "react"
import type { SmallRaceEdition } from "@/data/small-races"
import { HREF, separator, TITLE, winnerHref } from "./model"

// 優勝者の名前。登録のある人・組だけリンクにする
export const Winners: FC<{ edition: SmallRaceEdition }> = ({ edition }) =>
  edition.winners.length === 0 ? (
    <>—</>
  ) : (
    edition.winners.map((name, i) => {
      const href = winnerHref(name)
      return (
        <Fragment key={name}>
          {i > 0 && separator(edition)}
          {href ? <Link href={href}>{name}</Link> : name}
        </Fragment>
      )
    })
  )

// 小さな賞レースの記事への入口
export const SmallRacesLink = () => (
  <p>
    <span className="sticker" data-tone="red">
      特集
    </span>{" "}
    <Link href={HREF}>{TITLE}</Link>
  </p>
)
