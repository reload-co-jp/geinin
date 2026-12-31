import { TV_PROGRAMS } from "@/data/tv-programs"
import dump from "@/data/tv.json"
import { graph, programIds, today } from "@/lib/db"
import { nodeHref, normalize } from "@/lib/graph"
import { nodeOfTvName } from "@/lib/node-of-name"
import { schedule, subtitleOf, type TvDump } from "@/lib/tv"

export const HREF = "/programs/latest/"

const tv = dump as TvDump
export const fetchedAt = tv.fetched_at

const nameOf = new Map(TV_PROGRAMS.map((p) => [p.id, p.name]))
// 出演芸人をまとめた番組ページ（/programs/<slug>/）のある番組
const programByName = new Map(
  programIds.map((id) => [normalize(graph.nodes.get(id)!.label), id])
)

// 登録のある芸人と同じ名前の別人（アイドルなど）か、誰のことか確かめられない名前。リンクしない
const NOT_THEM = new Set([
  "渡辺翔太", // Snow Man
  "佐藤大樹", // FANTASTICS
  "やす",
  "しんや",
  "じん",
  "たむたむ",
  "りゅうのすけ",
])
export const comedianOf = (name: string) =>
  NOT_THEM.has(name) ? null : nodeOfTvName(name)

// 芸人の出演が1組も確かめられない回は載せない
export const episodes = tv.episodes.flatMap((e) => {
  const program = nameOf.get(e.program)
  if (!program) return []
  const resolved = e.cast.map((name) => ({ name, id: comedianOf(name) }))
  const comedians = [
    ...new Set(resolved.flatMap((c) => (c.id ? [c.id] : []))),
  ].map((id) => {
    const n = graph.nodes.get(id)!
    return { id, name: n.label, photo: n.photo, href: nodeHref(id) }
  })
  if (!comedians.length) return []
  const page = programByName.get(normalize(program))
  return [
    {
      program,
      programHref: page ? nodeHref(page) : null,
      url: e.url,
      subtitle: subtitleOf(e.title, program),
      date: e.date,
      station: e.station,
      comedians,
      // 当サイトに登録のない出演者（芸人以外を含む）
      others: resolved.filter((c) => !c.id).map((c) => c.name),
    },
  ]
})
export type Episode = (typeof episodes)[number]

export const sections = schedule(episodes, today)
