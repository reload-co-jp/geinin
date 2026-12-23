import { blocksOf, worksOf } from "@/app/tokushu/works/model"
import { worksMetadata, WorksArticle } from "@/app/tokushu/works/view"

const works = worksOf("movies")
const [recent, awarded] = blocksOf.movies
const DESCRIPTION = `お笑い芸人が出演・監督した映画${works.length}本を紹介。大悟の主演作『箱の中の羊』など2025年以降の新作、日本アカデミー賞やブルーリボン賞を受けた出演作、北野武・松本人志・内村光良らの監督作をまとめました。`

export const metadata = worksMetadata("movies", DESCRIPTION)

const Page = () => (
  <WorksArticle
    kind="movies"
    description={DESCRIPTION}
    lead={`主演に抜てきされて映画賞を受けた人、自らメガホンを取った人。お笑い芸人が俳優や監督として関わった映画${works.length}本を、役名や受賞歴とともにまとめました。`}
    points={[
      <>
        2025年以降の公開作は<b>{recent.works.length}本</b>
        （公開予定を含む）を紹介
      </>,
      <>
        芸人の演技が映画賞で評価された作品は<b>{awarded.works.length}本</b>
        を紹介
      </>,
    ]}
    notes={[
      "日付は日本での劇場公開日または配信開始日です。地域で先に公開された作品は、全国公開の日を載せています。",
      "公開日・役名・受賞・興行収入は、Wikipediaの各記事と報道をもとにしています。公開前の作品は予定が変わることがあります。",
    ]}
  />
)

export default Page
