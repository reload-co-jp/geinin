import { graph } from "@/lib/db"
import { AREAS, PROGRAMS, type Program } from "./data"

export const HREF = "/tokushu/radio/"
export const TITLE =
  "芸人のラジオ番組まとめ｜放送局別の一覧と曜日別の番組表【2026年12月】"

export const DAYS = [..."月火水木金土日"]

// 「25:30」を0時からの分にする
export const minutes = (time: string) => {
  const [h, m] = time.split(":").map(Number)
  return h * 60 + m
}

const byTime = (a: Program, b: Program) =>
  minutes(a.from) - minutes(b.from) || minutes(a.to) - minutes(b.to)

// 「月〜木」「月・水」のように曜日をまとめる
export const daysLabel = (days: string) =>
  days.length > 2 && DAYS.join("").includes(days)
    ? `${days[0]}〜${days.at(-1)}`
    : [...days].join("・")

export const byArea = AREAS.map(([id, title]) => ({
  id,
  title,
  programs: PROGRAMS.filter((p) => p.area === id).toSorted(
    (a, b) => DAYS.indexOf(a.days[0]) - DAYS.indexOf(b.days[0]) || byTime(a, b)
  ),
}))

export const byDay = DAYS.map((day) => ({
  day,
  programs: PROGRAMS.filter((p) => p.days.includes(day)).toSorted(byTime),
}))

// 始まった年が分かる番組を、古い順に
export const oldest = PROGRAMS.flatMap((p) =>
  p.since ? [{ ...p, since: p.since }] : []
).toSorted((a, b) => a.since - b.since)

// 個人・組の名義ごとの担当番組。同じ人でも、個人の番組と組の番組は別に数える
export const hosts = [
  ...Map.groupBy(
    PROGRAMS.flatMap((p) => p.who.map((w) => ({ w, p }))),
    ({ w }) => w[0]
  ).values(),
]
  .map((xs) => ({ who: xs[0].w, programs: xs.map((x) => x.p) }))
  .toSorted((a, b) => b.programs.length - a.programs.length)
export const busiest = hosts.filter((h) => h.programs.length >= 3)

export const topPhotos = ["g:audrey", "g:bakusho", "g:bananaman"]
  .concat(PROGRAMS.flatMap((p) => p.who.flatMap(([, id]) => id ?? [])))
  .filter((id) => graph.nodes.get(id)?.photo)

export const featured = new Set(
  PROGRAMS.flatMap((p) => p.who.flatMap(([, id]) => id ?? []))
)
