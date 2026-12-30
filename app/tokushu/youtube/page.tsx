import { featureMetadata } from "@/app/tokushu/feature"
import { FeaturePage } from "@/app/tokushu/feature-page"
import { feature } from "./data"

export const metadata = featureMetadata(feature)

const Page = () => <FeaturePage feature={feature} photos />

export default Page
