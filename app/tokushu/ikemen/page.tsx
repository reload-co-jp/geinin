import { FC } from "react"
import { featureMetadata } from "@/app/tokushu/feature"
import { FeaturePage } from "@/app/tokushu/feature-page"
import { ikemen as feature } from "@/app/tokushu/talents/data"

export const metadata = featureMetadata(feature)

const Page: FC = () => <FeaturePage feature={feature} photos />

export default Page
