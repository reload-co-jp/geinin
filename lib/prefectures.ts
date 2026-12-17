// 都道府県（北から JIS 順）。slug はページの URL に使う
export const PREFECTURES = [
  ["hokkaido", "北海道", "北海道"],
  ["aomori", "青森県", "東北"],
  ["iwate", "岩手県", "東北"],
  ["miyagi", "宮城県", "東北"],
  ["akita", "秋田県", "東北"],
  ["yamagata", "山形県", "東北"],
  ["fukushima", "福島県", "東北"],
  ["ibaraki", "茨城県", "関東"],
  ["tochigi", "栃木県", "関東"],
  ["gunma", "群馬県", "関東"],
  ["saitama", "埼玉県", "関東"],
  ["chiba", "千葉県", "関東"],
  ["tokyo", "東京都", "関東"],
  ["kanagawa", "神奈川県", "関東"],
  ["niigata", "新潟県", "中部"],
  ["toyama", "富山県", "中部"],
  ["ishikawa", "石川県", "中部"],
  ["fukui", "福井県", "中部"],
  ["yamanashi", "山梨県", "中部"],
  ["nagano", "長野県", "中部"],
  ["gifu", "岐阜県", "中部"],
  ["shizuoka", "静岡県", "中部"],
  ["aichi", "愛知県", "中部"],
  ["mie", "三重県", "近畿"],
  ["shiga", "滋賀県", "近畿"],
  ["kyoto", "京都府", "近畿"],
  ["osaka", "大阪府", "近畿"],
  ["hyogo", "兵庫県", "近畿"],
  ["nara", "奈良県", "近畿"],
  ["wakayama", "和歌山県", "近畿"],
  ["tottori", "鳥取県", "中国"],
  ["shimane", "島根県", "中国"],
  ["okayama", "岡山県", "中国"],
  ["hiroshima", "広島県", "中国"],
  ["yamaguchi", "山口県", "中国"],
  ["tokushima", "徳島県", "四国"],
  ["kagawa", "香川県", "四国"],
  ["ehime", "愛媛県", "四国"],
  ["kochi", "高知県", "四国"],
  ["fukuoka", "福岡県", "九州・沖縄"],
  ["saga", "佐賀県", "九州・沖縄"],
  ["nagasaki", "長崎県", "九州・沖縄"],
  ["kumamoto", "熊本県", "九州・沖縄"],
  ["oita", "大分県", "九州・沖縄"],
  ["miyazaki", "宮崎県", "九州・沖縄"],
  ["kagoshima", "鹿児島県", "九州・沖縄"],
  ["okinawa", "沖縄県", "九州・沖縄"],
].map(([slug, name, region]) => ({ slug, name, region }))

export const prefectureBySlug = new Map(PREFECTURES.map((p) => [p.slug, p]))

const stem = (name: string) =>
  name === "北海道" ? name : name.replace(/[都府県]$/, "")

// 「大阪府堺市」「大阪」「[[兵庫県]][[尼崎市]]」→ 最初に出てくる都道府県名。
// 「東京都→大阪府」のように複数あれば最初のもの。都道府県が読み取れなければ null
export const prefectureOf = (text: string | null | undefined) => {
  if (!text) return null
  const s = text.normalize("NFKC")
  let best: { name: string; at: number } | null = null
  for (const { name } of PREFECTURES) {
    // 正式名、または語幹の直後が都道府県の接尾辞以外（「大阪」「大阪市」）。
    // 「京都」は「東京都」の一部なので、直前が「東」のときは数えない
    const lead = name === "京都府" ? "(?<!東)" : ""
    const m = new RegExp(`${name}|${lead}${stem(name)}(?![都府県])`).exec(s)
    if (m && (!best || m.index < best.at)) best = { name, at: m.index }
  }
  return best?.name ?? null
}
