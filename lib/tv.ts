// scripts/collect-tv.ts が WEBザテレビジョンの放送内容一覧から集めた、番組の放送回と出演者
import { plainText } from "@/lib/ametalk"

export type TvEpisode = {
  // data/tv-programs.ts の番組 id
  program: string
  url: string
  title: string
  date: string // YYYY-MM-DD
  station: string
  // 出演者欄の名前（芸人以外も含む）
  cast: string[]
}
export type TvDump = {
  // 番組ごとの取得日のうち、最も古い日
  fetched_at: string
  program_fetched_at: Record<string, string>
  episodes: TvEpisode[]
}

// ページに出す範囲。今日から見て何日前の放送まで載せるか（これからの放送はすべて）
export const PAST_DAYS = 14

export const daysAgo = (today: string, days: number) =>
  new Date(Date.parse(today) - days * 864e5).toISOString().slice(0, 10)

// 放送内容の一覧ページから、回ごとの事実だけを取り出す。番組内容の文章は読まない。
// 放送日か出演者の載っていない回は除く
export const parseEpisodes = (html: string, program: string): TvEpisode[] =>
  html
    .split(/<div class="?programdetail__item"?>/)
    .slice(1)
    .flatMap((block) => {
      const path = block.match(/href="?(\/program\/\d+\/\d+\/)/)?.[1]
      const title = block.match(/detail__ttl"?>([\s\S]*?)<div/)?.[1]
      const d = block.match(
        /ttl__sub"?>\s*(\d{4})年(\d{1,2})月(\d{1,2})日([^<]*)</
      )
      const cast = [
        ...new Set(
          [
            ...block.matchAll(/talentlist__item"?>\s*<a[^>]*>([^<]+)<\/a>/g),
          ].map((m) => plainText(m[1]))
        ),
      ]
      if (!path || !title || !d || !cast.length) return []
      return [
        {
          program,
          url: `https://thetv.jp${path}`,
          title: plainText(title),
          date: `${d[1]}-${d[2].padStart(2, "0")}-${d[3].padStart(2, "0")}`,
          // 「TBS ※8分枠小」のような注記は落とす
          station: plainText(d[4].split("※")[0]),
          cast,
        },
      ]
    })

// 題名の頭にある番組名を省く。番組名だけの回は空文字
export const subtitleOf = (title: string, program: string) => {
  const t = title.replace(/\s+/g, " ").trim()
  return t.startsWith(program) ? t.slice(program.length).trim() : t
}

// 今日・これから（近い順）・最近（新しい順）に、日付ごとにまとめる
export const schedule = <T extends { date: string }>(
  episodes: T[],
  today: string
) => {
  const from = daysAgo(today, PAST_DAYS)
  const byDate = [
    ...Map.groupBy(
      episodes.filter((e) => e.date >= from),
      (e) => e.date
    ),
  ].toSorted(([a], [b]) => a.localeCompare(b))
  return {
    today: byDate.filter(([d]) => d === today),
    upcoming: byDate.filter(([d]) => d > today),
    recent: byDate.filter(([d]) => d < today).toReversed(),
  }
}
