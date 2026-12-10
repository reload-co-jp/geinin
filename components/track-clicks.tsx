"use client"
import { useEffect } from "react"

// data-ev 属性の付いたリンクのクリックを GA4 のイベントとして送る。
// リンク自体は通常の <a href>（JavaScript が無くても遷移できる）のまま、計測だけをここで行う。
// data-ev 以外の data-* はイベントのパラメータになる（data-source-person-id → source_person_id）
declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void
  }
}

const snake = (k: string) => k.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`)

export const TrackClicks = () => {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = (e.target as Element | null)?.closest?.<HTMLElement>(
        "[data-ev]"
      )
      if (!el) return
      const { ev, ...params } = el.dataset
      if (!ev) return
      window.gtag?.(
        "event",
        ev,
        Object.fromEntries(
          Object.entries(params).map(([k, v]) => [snake(k), v])
        )
      )
    }
    document.addEventListener("click", onClick)
    return () => document.removeEventListener("click", onClick)
  }, [])
  return null
}
