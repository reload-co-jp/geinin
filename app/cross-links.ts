// 一覧ページどうしを横につなぐリンク（サーバー側の静的生成専用）。
// 載っている芸人を別の切り口で数え、同じ顔ぶれの多い一覧ページを選ぶ
import { years as ageYears } from "@/app/age/shared"
import { bloodHref, types } from "@/app/blood/model"
import { years as dokiYears } from "@/app/doki/shared"
import { fromHref, prefectures } from "@/app/from/shared"
import { indexedTerms } from "@/app/nsc/shared"
import { topicHref, topicsOf } from "@/app/shumi/model"
import {
  agencyIndexable,
  agencyName,
  geiOf,
  membersOfGroup,
  personById,
} from "@/lib/db"
import { geiHref, geiTagBySlug } from "@/lib/gei-tags"

export type Axis =
  "from" | "age" | "doki" | "nsc" | "agency" | "gei" | "shumi" | "blood"
export type CrossLink = { href: string; label: string; count: number }
export type CrossSection = { axis: Axis; title: string; links: CrossLink[] }

type Target = { href: string; label: string }

const index = <T>(
  xs: readonly T[],
  target: (x: T) => Target,
  ids: (x: T) => string[]
) => {
  const out = new Map<string, Target>()
  for (const x of xs) {
    const t = target(x)
    for (const id of ids(x)) out.set(id, t)
  }
  return (id: string) => out.get(id) ?? null
}

const agencyTargets = new Map<string, Target | null>()
const agencyTarget = (id: string): Target | null => {
  const agencyId = personById.get(id.slice(2))?.agency_id
  if (!agencyId) return null
  let t = agencyTargets.get(agencyId)
  if (t === undefined) {
    const name = agencyName(agencyId)
    t =
      name && agencyIndexable(agencyId)
        ? { href: `/agencies/${agencyId}/`, label: name }
        : null
    agencyTargets.set(agencyId, t)
  }
  return t
}

const one = (f: (id: string) => Target | null) => (id: string) => {
  const t = f(id)
  return t ? [t] : []
}

const AXES: { axis: Axis; title: string; of: (id: string) => Target[] }[] = [
  {
    axis: "from",
    title: "出身地",
    of: one(
      index(
        prefectures,
        (p) => ({ href: fromHref(p.slug), label: `${p.name}出身` }),
        (p) => p.personIds.flat()
      )
    ),
  },
  {
    axis: "age",
    title: "生まれ年",
    of: one(
      index(
        ageYears,
        ([y]) => ({ href: `/age/${y}/`, label: `${y}年生まれ` }),
        ([, ps]) => ps.map((p) => p.id)
      )
    ),
  },
  {
    axis: "doki",
    title: "デビュー年",
    of: one(
      index(
        dokiYears,
        ([y]) => ({ href: `/doki/${y}/`, label: `${y}年デビュー` }),
        ([, ps]) => ps.map((p) => p.id)
      )
    ),
  },
  {
    axis: "nsc",
    title: "NSCの期",
    of: one(
      index(
        indexedTerms,
        (t) => ({ href: t.href, label: t.label }),
        (t) => t.members.map((m) => `p:${m.id}`)
      )
    ),
  },
  { axis: "agency", title: "事務所", of: one(agencyTarget) },
  {
    axis: "gei",
    title: "芸の種類",
    of: (id) =>
      geiOf(id).map(({ slug }) => ({
        href: geiHref(slug),
        label: geiTagBySlug.get(slug)!.label,
      })),
  },
  {
    axis: "shumi",
    title: "趣味・特技",
    of: (id) =>
      topicsOf(id).map((t) => ({ href: topicHref(t.slug), label: t.label })),
  },
  {
    axis: "blood",
    title: "血液型",
    of: one(
      index(
        types,
        (t) => ({ href: bloodHref(t.slug), label: t.label }),
        (t) => t.members.map((m) => m.id)
      )
    ),
  },
]

export const CROSS_SHOWN = 6

// コンビ・グループは現在のメンバーに読み替える
const peopleOf = (ids: Iterable<string>) => [
  ...new Set(
    [...ids].flatMap((id) =>
      id.startsWith("g:")
        ? (membersOfGroup.get(id.slice(2)) ?? [])
            .filter((m) => m.status === "current")
            .map((m) => `p:${m.person_id}`)
        : [id]
    )
  ),
]

// ids: 一覧に載っている芸人・コンビ。exclude: その一覧自身の切り口
// min: 何人以上に共通するものを出すか
export const crossSections = (
  ids: Iterable<string>,
  { exclude = [], min = 2 }: { exclude?: Axis[]; min?: number } = {}
): CrossSection[] => {
  const people = peopleOf(ids)
  return AXES.filter((a) => !exclude.includes(a.axis)).flatMap(
    ({ axis, title, of }) => {
      const counts = new Map<string, CrossLink>()
      for (const id of people)
        for (const t of of(id)) {
          const cur = counts.get(t.href)
          if (cur) cur.count++
          else counts.set(t.href, { ...t, count: 1 })
        }
      const links = [...counts.values()]
        .filter((l) => l.count >= min)
        .toSorted((a, b) => b.count - a.count || (a.href < b.href ? -1 : 1))
        .slice(0, CROSS_SHOWN)
      return links.length ? [{ axis, title, links }] : []
    }
  )
}
