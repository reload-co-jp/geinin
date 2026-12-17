import { prefectures } from "@/app/from/shared"
import { FromView, fromMetadata } from "./view"

type Props = { params: Promise<{ pref: string }> }

export const generateStaticParams = () =>
  prefectures.map((p) => ({ pref: p.slug }))

export const generateMetadata = async ({ params }: Props) =>
  fromMetadata((await params).pref, 1)

const Page = async ({ params }: Props) => (
  <FromView slug={(await params).pref} page={1} />
)

export default Page
