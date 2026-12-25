import Link from "next/link"
import { notFound } from "next/navigation"
import { CrossLinks } from "@/components/cross-links"
import { JsonLd } from "@/components/json-ld"
import { NodeDetail } from "@/components/node-detail"
import { edgeIndex, graph, isThin, programIds } from "@/lib/db"
import { nodeHref, programSlug } from "@/lib/graph"
import { relatedPrograms } from "@/lib/program-links"

type Props = { params: Promise<{ slug: string }> }

const bySlug = new Map(programIds.map((id) => [programSlug(id.slice(2)), id]))

export const generateStaticParams = () =>
  [...bySlug.keys()].map((slug) => ({ slug }))

export const generateMetadata = async ({ params }: Props) => {
  const id = bySlug.get((await params).slug)
  if (!id) return {}
  const name = graph.nodes.get(id)!.label
  const cast = (edgeIndex.get(id) ?? []).map(
    (e) => graph.nodes.get(e.source)?.label
  )
  return {
    title: `${name}の出演芸人`,
    description: `${name}に出演したお笑い芸人・コンビ${cast.length}組（${cast.slice(0, 5).join("・")}${cast.length > 5 ? "ほか" : ""}）`,
    alternates: { canonical: nodeHref(id) },
    ...(isThin(id) && { robots: { index: false, follow: true } }),
  }
}

const Page = async ({ params }: Props) => {
  const id = bySlug.get((await params).slug)
  if (!id) notFound()
  const name = graph.nodes.get(id)!.label
  const related = relatedPrograms(id)
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "TVSeries",
          name: graph.nodes.get(id)!.label,
          url: `https://geinin.reload.co.jp${nodeHref(id)}`,
          actor: (edgeIndex.get(id) ?? []).map((e) => ({
            "@type": e.source.startsWith("g:") ? "PerformingGroup" : "Person",
            name: graph.nodes.get(e.source)?.label,
            url: `https://geinin.reload.co.jp${nodeHref(e.source)}`,
          })),
        }}
      />
      <NodeDetail nodeId={id} />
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
