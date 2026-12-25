import Link from "next/link"
import { FC } from "react"
import { talents } from "./data"

const byId = Map.groupBy(
  talents.flatMap((f) =>
    [
      ...new Set(f.sections.flatMap((s) => s.entries.flatMap((e) => e.who))),
    ].map((id) => ({ id, feature: f }))
  ),
  (x) => x.id
)

// 「歌がうまい芸人」などのまとめへの入口。その芸人・組が載っているまとめだけ出す
export const TalentLinks: FC<{ nodeId: string }> = ({ nodeId }) => {
  const listed = byId.get(nodeId)
  return listed ? (
    <div className="page">
      {listed.map(({ feature: f }) => (
        <p key={f.href}>
          <span className="sticker" data-tone="red">
            特集
          </span>{" "}
          <Link href={f.href}>{f.title}</Link>
        </p>
      ))}
    </div>
  ) : null
}
