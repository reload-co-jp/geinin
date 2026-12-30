import { notFound } from "next/navigation"
import { CrossLinks } from "@/components/cross-links"
import { NodeDetail } from "@/components/node-detail"
import { JsonLd } from "@/components/json-ld"
import { M1TokushuBanner } from "@/app/tokushu/m1-2026/banner"
import { AgeGapLink } from "@/app/tokushu/age-gap/link"
import { DattaiLink } from "@/app/tokushu/dattai/link"
import { KaisanLink } from "@/app/tokushu/kaisan/link"
import { LastYearLink } from "@/app/tokushu/m1-last-year/link"
import { AllzatsuLink } from "@/app/tokushu/allzatsu/link"
import { DaigakuLink } from "@/app/tokushu/daigaku-owarai/link"
import { OmoshirosoLink } from "@/app/tokushu/omoshiroso-2027/link"
import { KaimeiLink } from "@/app/tokushu/kaimei/link"
import { YoutubeFeatureLink } from "@/app/tokushu/youtube/link"
import { RadioLink } from "@/app/tokushu/radio/link"
import { TalentLinks } from "@/app/tokushu/talents/link"
import { WorksLinks } from "@/app/tokushu/works/link"
import { xUrl } from "@/lib/x"
import { groupMeta } from "@/lib/meta"
import {
  agencyName,
  db,
  departures,
  groupById,
  isNoindex,
  ownUrls,
  xOf,
  personById,
} from "@/lib/db"

type Props = { params: Promise<{ id: string }> }

export const generateStaticParams = () => db.groups.map((g) => ({ id: g.id }))

export const generateMetadata = async ({ params }: Props) => {
  const { id } = await params
  const meta = groupMeta(id)
  return meta
    ? {
        ...meta,
        alternates: { canonical: `/groups/${id}/` },
        ...(isNoindex(`g:${id}`) && { robots: { index: false, follow: true } }),
      }
    : {}
}

const Page = async ({ params }: Props) => {
  const { id } = await params
  const g = groupById.get(id)
  if (!g) notFound()
  const agency = agencyName(g.agency_id)
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "PerformingGroup",
          name: g.name,
          alternateName: [g.reading, ...g.aliases],
          sameAs: [
            ...ownUrls(g.source_ids),
            ...xOf(g.source_ids, false).map((a) => xUrl(a.handle)),
          ],
          url: `https://geinin.reload.co.jp/groups/${id}/`,
          image: g.photo_url
            ? new URL(g.photo_url, "https://geinin.reload.co.jp").href
            : undefined,
          foundingDate: g.formation_date ?? undefined,
          dissolutionDate: g.dissolution_date ?? undefined,
          member: db.memberships
            .filter((m) => m.group_id === id)
            .map((m) => ({
              "@type": "Person",
              name: personById.get(m.person_id)?.name,
              url: `https://geinin.reload.co.jp/people/${m.person_id}/`,
            })),
          parentOrganization: agency
            ? { "@type": "Organization", name: agency }
            : undefined,
        }}
      />
      <M1TokushuBanner nodeId={`g:${id}`} />
      <NodeDetail nodeId={`g:${id}`} />
      <div className="page">
        <CrossLinks
          name={g.name}
          title={`${g.name}のメンバーと同じ出身地・世代の芸人を探す`}
          ids={[`g:${id}`]}
          exclude={["agency", "shumi", "blood"]}
          min={1}
        />
      </div>
      <LastYearLink nodeId={`g:${id}`} />
      <OmoshirosoLink nodeId={`g:${id}`} />
      <AllzatsuLink nodeId={`g:${id}`} />
      <DaigakuLink nodeId={`g:${id}`} />
      <RadioLink nodeId={`g:${id}`} />
      <WorksLinks nodeId={`g:${id}`} />
      <TalentLinks nodeId={`g:${id}`} />
      <KaimeiLink nodeId={`g:${id}`} />
      <YoutubeFeatureLink nodeId={`g:${id}`} />
      <AgeGapLink nodeId={`g:${id}`} />
      {g.dissolution_date && (
        <div className="page">
          <KaisanLink />
        </div>
      )}
      {departures.departures.some((d) => d.group === id) && (
        <div className="page">
          <DattaiLink />
        </div>
      )}
    </>
  )
}

export default Page
