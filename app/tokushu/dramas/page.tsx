import { blocksOf, worksOf } from "@/app/tokushu/works/model"
import { worksMetadata, WorksArticle } from "@/app/tokushu/works/view"

const works = worksOf("dramas")
const leads = works.filter((w) => w.role?.includes("主演")).length
const nhk = blocksOf.dramas.find((b) => b.id === "nhk")!
const DESCRIPTION = `お笑い芸人が出演したテレビドラマ・配信ドラマ${works.length}本を紹介。イモトアヤコの『再生のウズメ』など2026年の主演作、明石家さんまや原田泰造の代表作、朝ドラ・大河ドラマに出た芸人と役名をまとめました。`

export const metadata = worksMetadata("dramas", DESCRIPTION)

const Page = () => (
  <WorksArticle
    kind="dramas"
    description={DESCRIPTION}
    lead={`月9から深夜ドラマ、配信作品、朝ドラ・大河まで。お笑い芸人が俳優として出演したドラマ${works.length}本を、役名とともにまとめました。`}
    points={[
      <>
        芸人が主演した作品は<b>{leads}本</b>を紹介
      </>,
      <>
        朝ドラ・大河ドラマからは<b>{nhk.works.length}本</b>を紹介
      </>,
    ]}
    notes={[
      "日付は放送・配信の開始日です。深夜の放送は、暦の上での日付で載せています。",
      "放送日・役名・受賞は、Wikipediaの各記事をもとにしています。続編のある作品は、最初の作品または本文でふれた出演作の日付です。",
    ]}
  />
)

export default Page
