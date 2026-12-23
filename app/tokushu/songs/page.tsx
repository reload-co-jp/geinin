import { kohaku } from "@/app/tokushu/works/data"
import { numberOnes, worksOf } from "@/app/tokushu/works/model"
import { Names, worksMetadata, WorksArticle } from "@/app/tokushu/works/view"

const count = worksOf("songs").length
const DESCRIPTION = `お笑い芸人が出した曲${count}曲を、発売日・最高順位とともに紹介。${numberOnes
  .slice(0, 3)
  .map((w) => `「${w.title}」`)
  .join(
    ""
  )}などオリコン1位のヒット曲、歌ネタから生まれた曲、紅白歌合戦に出場した芸人の一覧をまとめました。`

export const metadata = worksMetadata("songs", DESCRIPTION)

const Page = () => (
  <WorksArticle
    kind="songs"
    description={DESCRIPTION}
    lead={`漫才ブームの時代のレコードから、バラエティ番組発のユニット、動画で広まった歌ネタまで。お笑い芸人が歌ってきた${count}曲をまとめました。`}
    points={[
      <>
        ここで紹介する曲のうち、オリコン週間1位になったのは
        <b>{numberOnes.length}曲</b>
      </>,
      <>
        芸人が歌手として出場したNHK紅白歌合戦は、確認できただけで
        <b>{kohaku.length}回</b>
      </>,
    ]}
    extra={{
      id: "kohaku",
      title: "紅白歌合戦に出場した芸人",
      body: (
        <>
          <p>
            歌手または特別企画の歌い手として出場した芸人です。応援やゲストとしての出演は含めていません。
          </p>
          <div className="sfa-scroll">
            <table className="sfa-years">
              <thead>
                <tr>
                  <th>年</th>
                  <th>回</th>
                  <th>名義・曲・芸人</th>
                </tr>
              </thead>
              <tbody>
                {kohaku.map((k) => (
                  <tr key={k.year}>
                    <td>{k.year}年</td>
                    <td>第{k.count}回</td>
                    <td>
                      {k.name}「{k.song}」
                      <br />
                      <small>
                        <Names by={k.by} />
                      </small>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ),
    }}
    notes={[
      "順位は、ことわりのない限りオリコン週間シングルランキングの最高位です。古い曲の売り上げには、集計や発表の元によって差のあるものがあります。",
      "発売日・順位・売り上げ・受賞は、Wikipediaの各記事と報道をもとにしています。歌詞は載せていません。",
    ]}
  />
)

export default Page
