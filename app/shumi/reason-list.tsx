import { FC } from "react"
import type { LatestArticle } from "@/lib/latest"
import type { Expert } from "@/data/shumi-extra"
import { profileReason, type Appearance } from "./reasons"
import type { Member } from "./model"

const MAX = 70
const SHOWN = 2
const short = (s: string) => (s.length > MAX ? `${s.slice(0, MAX)}…` : s)
const month = (date: string) =>
  `${date.slice(0, 4)}年${Number(date.slice(5, 7))}月`

export const reasonCss = `
.shumi-why { list-style: none; padding: 0; display: grid; gap: .15rem; }
.shumi-why li { display: block; color: var(--muted); font-size: .75rem; line-height: 1.5; overflow-wrap: anywhere; }
.shumi-why b { margin-right: .35rem; color: var(--pop-text); font-size: .7rem; }
`

// その芸人を載せている理由を、出どころごとに1行ずつ並べる
export const Reasons: FC<{
  member?: Pick<Member, "skills" | "hobbies"> | null
  tv: Appearance[]
  notes?: Expert[]
  news?: LatestArticle
}> = ({ member, tv, notes = [], news }) => (
  <ul className="shumi-why">
    {member && (
      <li>
        <b>公式</b>
        {short(profileReason(member))}
      </li>
    )}
    {notes.map((n) => (
      <li key={n.url}>
        <b>{n.official ? "公式" : "記事"}</b>
        {n.text}（
        <a href={n.url} target="_blank" rel="noopener noreferrer">
          {n.source}
        </a>
        ）
      </li>
    ))}
    {tv.slice(0, SHOWN).map((a) => (
      <li key={a.url + a.theme}>
        <b>番組</b>
        アメトーーク！
        <a href={a.url} target="_blank" rel="noopener noreferrer">
          「{a.theme}」
        </a>
        （{month(a.date)}）に出演
      </li>
    ))}
    {tv.length > SHOWN && (
      <li>
        <b>番組</b>ほか{tv.length - SHOWN}回出演
      </li>
    )}
    {news && (
      <li>
        <b>記事</b>
        <a href={news.link} target="_blank" rel="noopener noreferrer">
          {short(news.title)}
        </a>
        （{month(news.date)}）
      </li>
    )}
  </ul>
)
