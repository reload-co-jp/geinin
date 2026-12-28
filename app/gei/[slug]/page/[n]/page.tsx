import { notFound } from "next/navigation"
import { validPage } from "@/lib/paging"
import { GEI_PAGE_SIZE, geiExtraPages, geiPageBySlug } from "../../../model"
import { geiMetadata, GeiView } from "../../view"

type Props = { params: Promise<{ slug: string; n: string }> }

const pageOf = (slug: string, n: string) =>
  validPage(n, geiPageBySlug.get(slug)?.members.length ?? 0, GEI_PAGE_SIZE)

export const generateStaticParams = () =>
  geiExtraPages().map(({ slug, n }) => ({ slug, n: String(n) }))

export const generateMetadata = async ({ params }: Props) => {
  const { slug, n } = await params
  const page = pageOf(slug, n)
  return page ? geiMetadata(slug, page) : {}
}

const Page = async ({ params }: Props) => {
  const { slug, n } = await params
  const page = pageOf(slug, n)
  if (!page) notFound()
  return <GeiView slug={slug} page={page} />
}

export default Page
