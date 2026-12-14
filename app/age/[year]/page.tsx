import { years } from "@/app/age/shared"
import { AgeView, ageMetadata } from "./view"

type Props = { params: Promise<{ year: string }> }

export const generateStaticParams = () =>
  years.map(([y]) => ({ year: String(y) }))

export const generateMetadata = async ({ params }: Props) =>
  ageMetadata((await params).year, 1)

const Page = async ({ params }: Props) => (
  <AgeView year={(await params).year} page={1} />
)

export default Page
