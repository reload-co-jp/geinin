import Link from "next/link"
import { notFound } from "next/navigation"
import { CrossLinks } from "@/components/cross-links"
import { JsonLd } from "@/components/json-ld"
import { Moved, movedMetadata } from "@/components/moved"
import { NodeDetail } from "@/components/node-detail"
import {
  edgeIndex,
  graph,
  isThin,
  movedPrograms,
  programFactsOf,
  programIds,
} from "@/lib/db"
import { nodeHref, programSlug } from "@/lib/graph"
import { factPeriod } from "@/lib/program-info"
import { relatedPrograms } from "@/lib/program-links"
import { programSections } from "./sections"

type Props = { params: Promise<{ slug: string }> }

const bySlug = new Map(programIds.map((id) => [programSlug(id.slice(2)), id]))
// 書き方の違う番組名をまとめる前の URL
const moved = new Map(movedPrograms.map((m) => [programSlug(m.title), m.to]))

export const generateStaticParams = () =>
  [...bySlug.keys(), ...moved.keys()].map((slug) => ({ slug }))

export const generateMetadata = async ({ params }: Props) => {
  const { slug } = await params
  const to = moved.get(slug)
  if (to)
    return movedMetadata(
      nodeHref(to),
      `${graph.nodes.get(to)!.label}の出演芸人`
    )
  const id = bySlug.get(slug)
  if (!id) return {}
  const name = graph.nodes.get(id)!.label
  const cast = (edgeIndex.get(id) ?? []).map(
    (e) => graph.nodes.get(e.source)?.label
  )
  const facts = programFactsOf(id)
  const period = facts && factPeriod(facts)
  // title には、ページに載っている項目だけを添える
  const extras = [
    facts?.hosts.length && "司会",
    !facts?.hosts.length && facts?.cast.length && "レギュラー",
    period && "放送期間",
  ].filter(Boolean)
  return {
    title: `${name}の出演芸人${cast.length}組${extras.length ? `｜${extras.join("・")}` : ""}`,
    description: [
      `${name}${facts?.stations[0] ? `（${facts.stations[0]}）` : ""}に出演したお笑い芸人・コンビ${cast.length}組（${cast.slice(0, 5).join("・")}${cast.length > 5 ? "ほか" : ""}）`,
      period && `放送期間は${period.replace(/\s*[-–〜～]\s*$/, "から")}`,
      facts?.hosts.length && `司会は${facts.hosts.slice(0, 3).join("、")}`,
    ]
      .filter(Boolean)
      .join("。"),
    alternates: { canonical: nodeHref(id) },
    ...(isThin(id) && { robots: { index: false, follow: true } }),
  }
}

const Page = async ({ params }: Props) => {
  const { slug } = await params
  const to = moved.get(slug)
  if (to)
    return (
      <Moved
        to={nodeHref(to)}
        title={`${graph.nodes.get(to)!.label}の出演芸人`}
      />
    )
  const id = bySlug.get(slug)
  if (!id) notFound()
  const name = graph.nodes.get(id)!.label
  const related = relatedPrograms(id)
  const facts = programFactsOf(id)
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "TVSeries",
          name,
          ...(facts?.genres.length && { genre: facts.genres }),
          url: `https://geinin.reload.co.jp${nodeHref(id)}`,
          actor: (edgeIndex.get(id) ?? []).map((e) => ({
            "@type": e.source.startsWith("g:") ? "PerformingGroup" : "Person",
            name: graph.nodes.get(e.source)?.label,
            url: `https://geinin.reload.co.jp${nodeHref(e.source)}`,
          })),
        }}
      />
      <NodeDetail nodeId={id} extra={programSections(id)} />
      <div className="page" style={{ marginTop: "1.5rem" }}>
        {related.length > 0 && (
          <section>
            <h2 className="section-title">「{name}」と出演芸人が重なる番組</h2>
            <ul className="nd-chips">
              {related.map((p) => (
                <li key={p.id}>
                  <Link className="chip" href={nodeHref(p.id)} prefetch={false}>
                    {p.name}
                    <small>{p.shared}組が共通</small>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        <CrossLinks
          name={`「${name}」の出演芸人`}
          ids={(edgeIndex.get(id) ?? []).map((e) => e.source)}
        />
      </div>
    </>
  )
}

export default Page
