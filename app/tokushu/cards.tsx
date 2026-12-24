import Link from "next/link"
import { FC } from "react"
import type { CatalogItem } from "./catalog"

// 特集記事の紹介カード。トップと /tokushu/ で共用する

export const cardCss = `
.fc-grid { list-style: none; padding: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1rem; }
.fc-leads { list-style: none; padding: 0; display: grid; grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr); gap: 1rem; }
.fc-grid > li, .fc-leads > li { display: grid; }
.fc { display: flex; flex-direction: column; text-decoration: none; background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); overflow: hidden; }
.fc:hover { border-color: var(--accent); }
.fc:hover .fc-title { color: var(--accent-text); }
.fc-faces { display: flex; gap: 2px; height: 8.5rem; background: var(--line); }
.fc-faces img { flex: 1; min-width: 0; height: 100%; object-fit: cover; object-position: top; background: #fff; }
.fc-body { display: grid; gap: .35rem; align-content: start; padding: .9rem 1.1rem 1.1rem; }
.fc-cat { font-size: .75rem; font-weight: 800; color: var(--accent-text); }
.fc-title { font-size: 1.05rem; line-height: 1.45; font-weight: 800; }
.fc-sum { font-size: .82rem; line-height: 1.6; font-weight: 400; color: var(--muted); display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.fc[data-lead] .fc-faces { height: 13rem; }
.fc[data-lead] .fc-title { font-family: var(--display); font-weight: 400; font-size: clamp(1.25rem, 2.4vw, 1.65rem); line-height: 1.35; }
.fc[data-lead] .fc-sum { font-size: .9rem; }
@media (max-width: 860px) { .fc-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 600px) {
  .fc-grid, .fc-leads { grid-template-columns: minmax(0, 1fr); gap: .7rem; }
  /* 小さいカードは写真1枚を左に置いて高さを抑える */
  .fc:not([data-lead]) { flex-direction: row; }
  .fc:not([data-lead]) .fc-faces { flex: 0 0 6rem; height: auto; min-height: 7rem; position: relative; }
  .fc:not([data-lead]) .fc-faces img { position: absolute; inset: 0; width: 100%; }
  .fc:not([data-lead]) .fc-faces img:not(:first-child) { display: none; }
  .fc:not([data-lead]) .fc-body { padding: .7rem .9rem; }
  .fc:not([data-lead]) .fc-sum { -webkit-line-clamp: 2; }
  .fc[data-lead] .fc-faces { height: 9rem; }
}
`

export const FeatureCard: FC<{ item: CatalogItem; lead?: boolean }> = ({
  item,
  lead,
}) => (
  <Link href={item.href} className="fc" data-lead={lead || undefined}>
    {item.photos.length > 0 && (
      <span className="fc-faces">
        {item.photos.map((src) => (
          <img key={src} src={src} alt="" loading="lazy" decoding="async" />
        ))}
      </span>
    )}
    <span className="fc-body">
      <span className="fc-cat">{item.category}</span>
      <span className="fc-title">{item.title}</span>
      <span className="fc-sum">{item.summary}</span>
    </span>
  </Link>
)
