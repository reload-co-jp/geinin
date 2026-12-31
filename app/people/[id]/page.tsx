import { notFound } from "next/navigation"
import { NodeDetail } from "@/components/node-detail"
import { JsonLd } from "@/components/json-ld"
import { Moved, movedMetadata } from "@/components/moved"
import { BloodLink } from "@/app/blood/link"
import { HeightLink } from "@/app/tokushu/height/link"
import { M1JudgesLink } from "@/app/tokushu/m1-judges/link"
import { AllzatsuLink } from "@/app/tokushu/allzatsu/link"
import { DaigakuLink } from "@/app/tokushu/daigaku-owarai/link"
import { OmoshirosoLink } from "@/app/tokushu/omoshiroso-2027/link"
import { KaimeiLink } from "@/app/tokushu/kaimei/link"
import { YoutubeFeatureLink } from "@/app/tokushu/youtube/link"
import { RadioLink } from "@/app/tokushu/radio/link"
import { TalentLinks } from "@/app/tokushu/talents/link"
import { WorksLinks } from "@/app/tokushu/works/link"
import { xUrl } from "@/lib/x"
import { personMeta } from "@/lib/meta"
import {
  agencyName,
  db,
  groupById,
  groupsOfPerson,
  isNoindex,
  nodeInfo,
  ownUrls,
  xOf,
  personById,
} from "@/lib/db"

type Props = { params: Promise<{ id: string }> }

// 1人の芸人として登録していたが、組に直したもの。旧URLから組のページへ移す（id は同じ）
const MOVED_TO_GROUP = ["ohtapro-bankaradio"]
const movedTo = (id: string) =>
  MOVED_TO_GROUP.includes(id) ? groupById.get(id) : undefined

export const generateStaticParams = () => [
  ...db.people.map((p) => ({ id: p.id })),
  ...MOVED_TO_GROUP.map((id) => ({ id })),
]

export const generateMetadata = async ({ params }: Props) => {
  const { id } = await params
  const moved = movedTo(id)
  if (moved) return movedMetadata(`/groups/${id}/`, moved.name)
  const meta = personMeta(id)
  return meta
    ? {
        ...meta,
        alternates: { canonical: `/people/${id}/` },
        ...(isNoindex(`p:${id}`) && { robots: { index: false, follow: true } }),
      }
    : {}
}

const Page = async ({ params }: Props) => {
  const { id } = await params
  const moved = movedTo(id)
  if (moved) return <Moved to={`/groups/${id}/`} title={moved.name} />
  const p = personById.get(id)
  if (!p) notFound()
  const agency = agencyName(p.agency_id)
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Person",
          name: p.name,
          alternateName: [p.reading, ...p.aliases],
          jobTitle: "お笑い芸人",
          // 年まで・月までの部分日付は schema.org の Date にならないので出さない
          birthDate:
            p.birth_date && /^\d{4}-\d{2}-\d{2}$/.test(p.birth_date)
              ? p.birth_date
              : undefined,
          alumniOf: p.training_school
            ? { "@type": "EducationalOrganization", name: p.training_school }
            : undefined,
          sameAs: [
            ...ownUrls(p.source_ids),
            ...xOf(p.source_ids, true).map((a) => xUrl(a.handle)),
          ],
          url: `https://geinin.reload.co.jp/people/${id}/`,
          image: p.photo_url
            ? new URL(p.photo_url, "https://geinin.reload.co.jp").href
            : undefined,
          description: nodeInfo(`p:${id}`)?.biography ?? undefined,
          worksFor: agency
            ? { "@type": "Organization", name: agency }
            : undefined,
          memberOf: (groupsOfPerson.get(id) ?? []).map((m) => ({
            "@type": "PerformingGroup",
            name: groupById.get(m.group_id)?.name,
            url: `https://geinin.reload.co.jp/groups/${m.group_id}/`,
          })),
        }}
      />
      <NodeDetail nodeId={`p:${id}`} />
      <BloodLink nodeId={`p:${id}`} />
      <M1JudgesLink nodeId={`p:${id}`} />
      <OmoshirosoLink nodeId={`p:${id}`} />
      <AllzatsuLink nodeId={`p:${id}`} />
      <DaigakuLink nodeId={`p:${id}`} />
      <RadioLink nodeId={`p:${id}`} />
      <WorksLinks nodeId={`p:${id}`} />
      <TalentLinks nodeId={`p:${id}`} />
      <KaimeiLink nodeId={`p:${id}`} />
      <YoutubeFeatureLink nodeId={`p:${id}`} />
      <HeightLink nodeId={`p:${id}`} />
    </>
  )
}

export default Page
