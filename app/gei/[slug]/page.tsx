import { geiPages } from "../model"
import { geiMetadata, GeiView } from "./view"

type Props = { params: Promise<{ slug: string }> }

export const generateStaticParams = () =>
  geiPages.map((t) => ({ slug: t.slug }))

export const generateMetadata = async ({ params }: Props) =>
  geiMetadata((await params).slug, 1)

const Page = async ({ params }: Props) => (
  <GeiView slug={(await params).slug} page={1} />
)

export default Page
