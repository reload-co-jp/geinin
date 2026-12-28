import { describe, expect, it } from "vitest"
import { lastVipPage, matchVip, parseVipList } from "@/lib/vip-photos"

const article = (id: string, name: string, birth: string, genre: string) =>
  `<article>
<p class="talentComponent__photo lazy"><img src="https://www.vip-times.co.jp/spacer.gif" data-src="https://www.vip-times.co.jp/wp/wp-content/_talent/${id.toLowerCase()}.jpg" alt=""></p><h3>${name}<span>（ヨミ）</span></h3><p class="talentComponent__txt">${birth}<span></span><span>${genre}</span><a href="https://www.vip-times.co.jp/?talent_id=${id}"></a></p></article>`

describe("parseVipList", () => {
  it("名前・生年月日・ジャンル・写真を読み取る", () => {
    expect(
      parseVipList(
        article("M05-0161", "有吉　弘行", "1974年5月31日", "お笑いタレント") +
          article("G05-0063", "千鳥", "", "お笑いタレント")
      )
    ).toEqual([
      {
        id: "M05-0161",
        name: "有吉　弘行",
        birth: "1974-05-31",
        genre: "お笑いタレント",
        photo: "https://www.vip-times.co.jp/wp/wp-content/_talent/m05-0161.jpg",
      },
      {
        id: "G05-0063",
        name: "千鳥",
        birth: null,
        genre: "お笑いタレント",
        photo: "https://www.vip-times.co.jp/wp/wp-content/_talent/g05-0063.jpg",
      },
    ])
  })
  it("最後のページ番号を読む", () => {
    expect(lastVipPage('<a href="?paged=2">2</a><a href="?paged=12">')).toBe(12)
    expect(lastVipPage("")).toBe(1)
  })
})

describe("matchVip", () => {
  const ids = (
    t: { id: string; name: string; birth: string | null },
    html: string,
    others: { id: string; name: string }[] = []
  ) => matchVip([t], [t, ...others], parseVipList(html)).map((m) => m.talent.id)
  const p = { id: "p:a", name: "山田太郎", birth: "1980-01-02" }

  it("生年月日が一致すればジャンルを問わず同じ人とみなす", () => {
    expect(
      ids(p, article("M01-0001", "山田　太郎", "1980年1月2日", "俳優"))
    ).toEqual(["M01-0001"])
  })
  it("生年月日が食い違えば別人とみなす", () => {
    expect(
      ids(p, article("M01-0001", "山田　太郎", "1981年1月2日", "お笑い"))
    ).toEqual([])
    expect(
      ids(
        { ...p, birth: "1980" },
        article("M01-0001", "山田　太郎", "1981年1月2日", "お笑い")
      )
    ).toEqual([])
  })
  it("生年月日が分からなければ、お笑いで同名が1件だけのときに限る", () => {
    const t = { ...p, birth: null }
    const comic = article("M01-0001", "山田　太郎", "1980年1月2日", "お笑い")
    const actor = article("M01-0002", "山田　太郎", "1990年1月2日", "俳優")
    expect(ids(t, comic)).toEqual(["M01-0001"])
    expect(ids(t, actor)).toEqual([])
    expect(ids(t, comic + actor)).toEqual([])
    expect(ids(t, comic, [{ id: "p:b", name: "山田太郎" }])).toEqual([])
  })
  it("個人とグループを取り違えない", () => {
    expect(
      ids({ ...p, birth: null }, article("G01-0001", "山田太郎", "", "お笑い"))
    ).toEqual([])
  })
})
