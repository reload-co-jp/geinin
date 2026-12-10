import Link from "@/components/link"
import { FC } from "react"
import { finalists } from "./data"

const HREF = "/tokushu/m1-2026/"

// 特集への入口。トップと決勝進出9組のページに置き、特集へ内部リンクを集める。
// nodeId を渡すとその組の欄へ飛ばし、決勝進出者以外なら何も出さない
export const M1TokushuBanner: FC<{ nodeId?: string }> = ({ nodeId }) => {
  const f = nodeId ? finalists.find((x) => x.nodeId === nodeId) : null
  if (nodeId && !f) return null
  return (
    <Link
      href={f ? `${HREF}#${f.nodeId.slice(2)}` : HREF}
      className="card"
      style={{
        display: "grid",
        gap: ".2rem",
        maxWidth: 1000,
        margin: "0 auto 1rem",
        textDecoration: "none",
        borderLeft: "6px solid var(--accent)",
      }}
    >
      <span>
        <span className="sticker" data-tone="red">
          特集
        </span>{" "}
        <small>M-1グランプリ2026 決勝 12月20日（日）</small>
      </span>
      <strong style={{ fontSize: "1.05rem" }}>
        {f
          ? `${f.name}の優勝確率は？ M-1 2026 優勝予想・決勝進出者9組の戦績比較 →`
          : "【M-1 2026 優勝予想】決勝進出者9組の優勝確率ランキング →"}
      </strong>
    </Link>
  )
}
