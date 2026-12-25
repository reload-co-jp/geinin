// 趣味・特技のページに載せる根拠の補い。手入力。記事の本文と照合したものだけを入れる
export type Expert = {
  // app/shumi/model.ts の種類
  topic: string
  person: string
  // 記事から分かる事実
  text: string
  source: string
  url: string
  // 所属事務所の公式プロフィールなら true
  official?: boolean
}

// 公式プロフィールの趣味・特技欄に載っていなくても、その分野にくわしいと分かる芸人
export const experts: Expert[] = [
  {
    topic: "kaden",
    person: "p:ohtapro-tsuchidateruyuki",
    text: "特技欄に「白物家電」",
    source: "太田プロダクション",
    url: "https://www.ohtapro.co.jp/talent/tsuchidateruyuki.html",
    official: true,
  },
  {
    topic: "soccer",
    person: "p:ohtapro-tsuchidateruyuki",
    text: "特技欄に「サッカーの知識（80年代）」、趣味・特技欄に「フットサル」",
    source: "太田プロダクション",
    url: "https://www.ohtapro.co.jp/talent/tsuchidateruyuki.html",
    official: true,
  },
  {
    topic: "manga",
    person: "p:ohtapro-tsuchidateruyuki",
    text: "特技欄に「ガンダム」",
    source: "太田プロダクション",
    url: "https://www.ohtapro.co.jp/talent/tsuchidateruyuki.html",
    official: true,
  },
  {
    topic: "kaden",
    person: "p:y371",
    text: "家電製品アドバイザーの資格を持ち、“家電芸人”として活動",
    source: "HugKum",
    url: "https://hugkum.sho.jp/770291",
  },
  {
    topic: "biyo",
    person: "p:y6548",
    text: "美容メディア「VOCE」の連載をまとめた著書を2022年に刊行",
    source: "ダ・ヴィンチWeb",
    url: "https://ddnavi.com/article/d1049181/a/",
  },
  {
    topic: "biyo",
    person: "p:y724",
    text: "美容イベントを開き、「美容番長」として知られる",
    source: "デイリースポーツ",
    url: "https://www.daily.co.jp/gossip/2026/01/31/0019970522.shtml",
  },
]

// WEBザテレビジョンの一覧ではテーマごとの出演者が分からない「アメトーーク！」の回。
// 登録のない出演者は入れていない
export const extraEpisodes = [
  {
    topic: "kaden",
    theme: "家電芸人（2024年 年末SP）",
    date: "2024-12-30",
    url: "https://realsound.jp/tech/2024/12/post-1889711.html",
    source: "リアルサウンド",
    // 土田晃之、品川祐、松橋周太呂、かじがや卓哉、徳井義実、水田信二
    people: [
      "p:ohtapro-tsuchidateruyuki",
      "p:y55",
      "p:y2640",
      "p:y6537",
      "p:y123",
      "p:y2883",
    ],
  },
  {
    topic: "kaden",
    theme: "家電芸人（2024年 夏の3時間SP）",
    date: "2024-07-11",
    url: "https://news.livedoor.com/article/detail/26801573/",
    source: "ライブドアニュース",
    people: [
      "p:ohtapro-tsuchidateruyuki",
      "p:y55",
      "p:y2640",
      "p:y6537",
      "p:y123",
      "p:y2883",
    ],
  },
  {
    topic: "kaden",
    theme: "家電芸人（2017年 年末SP）",
    date: "2017-12-30",
    url: "https://getnavi.jp/homeappliances/216586/",
    source: "GetNavi web",
    // 土田晃之、品川祐、ユウキロック、松橋周太呂、かじがや卓哉、劇団ひとり
    people: [
      "p:ohtapro-tsuchidateruyuki",
      "p:y55",
      "p:yuukirokku",
      "p:y2640",
      "p:y6537",
      "p:ohtapro-gekidanhitori",
    ],
  },
]
