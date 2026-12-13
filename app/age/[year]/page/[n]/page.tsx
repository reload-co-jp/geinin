import { notFound } from "next/navigation"
import { validPage } from "@/lib/paging"
import {
  AGE_PAGE_SIZE,
  ageExtraPages,
  ageMetadata,
  ageTotal,
  AgeView,
} from "../../view"

type Props = { params: Promise<{ year: string; n: string }> }

export const generateStaticParams = () =>
  ageExtraPages().map(({ year, n }) => ({ year, n: String(n) }))

export const generateMetadata = async ({ params }: Props) => {
  const { year, n } = await params
  const page = validPage(n, ageTotal(year), AGE_PAGE_SIZE)
  return page ? ageMetadata(year, page) : {}
}

const Page = async ({ params }: Props) => {
  const { year, n } = await params
  const page = validPage(n, ageTotal(year), AGE_PAGE_SIZE)
  if (!page) notFound()
  return <AgeView year={year} page={page} />
}

export default Page
