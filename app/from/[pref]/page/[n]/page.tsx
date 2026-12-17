import { notFound } from "next/navigation"
import { validPage } from "@/lib/paging"
import {
  FROM_PAGE_SIZE,
  fromExtraPages,
  fromMetadata,
  fromTotal,
  FromView,
} from "../../view"

type Props = { params: Promise<{ pref: string; n: string }> }

export const generateStaticParams = () =>
  fromExtraPages().map(({ pref, n }) => ({ pref, n: String(n) }))

export const generateMetadata = async ({ params }: Props) => {
  const { pref, n } = await params
  const page = validPage(n, fromTotal(pref), FROM_PAGE_SIZE)
  return page ? fromMetadata(pref, page) : {}
}

const Page = async ({ params }: Props) => {
  const { pref, n } = await params
  const page = validPage(n, fromTotal(pref), FROM_PAGE_SIZE)
  if (!page) notFound()
  return <FromView slug={pref} page={page} />
}

export default Page
