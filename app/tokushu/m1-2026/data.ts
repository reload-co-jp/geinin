// M-1グランプリ2026 特集ページの手入力データ。
// M-1 の予選・決勝の戦績は登録データ（db.competitionResults）から引き、ここには
// M-1 以外の賞レースと、決勝進出者発表（2026年12月3日）時点の報道の事実、
// 決勝（2026年12月20日）の得点・最終決戦の票だけを置く。

export type AwardResult = "優勝" | "準優勝" | "決勝" | "本選"

export type Award = {
  year: number
  race: string
  // 表示用の結果（「大賞」「新人賞」「決勝6位」など大会ごとの呼び方）
  label: string
  result: AwardResult
  // メンバーの前のコンビ・ユニットでの記録なら、その名前
  prev?: string
}

export type Finalist = {
  nodeId: string
  name: string
  agency: string
  // 結成年。資料で分かれるものは両方書く
  formed: string
  // 2026年大会が出場資格の最後の年か。資料で分かれるときは null
  lastYear: boolean | null
  // 報道の「◯年連続◯回目」「初」
  count: string
  catchCopy: string
  awards: Award[]
  take: string
}

export const EVENT = {
  entries: 12663,
  semifinal: "2026年12月3日（木）東京・NEW PIER HALL",
  revival: "2026年12月20日（日）15:00〜18:30 東京・EX THEATER ROPPONGI",
  final: "2026年12月20日（日）18:30〜22:10 ABCテレビ・テレビ朝日系で生放送",
  announced: "2026-12-03",
}

// 発表順
export const finalists: Finalist[] = [
  {
    nodeId: "g:y9272",
    name: "ジョックロック",
    agency: "吉本興業",
    formed: "2022年",
    lastYear: false,
    count: "2年ぶり2回目",
    catchCopy:
      "NHK新人お笑い大賞2年連続準優勝の「無冠の新星」。勝てば最速タイの結成4年V",
    awards: [
      {
        year: 2023,
        race: "NHK新人お笑い大賞",
        label: "準優勝",
        result: "準優勝",
      },
      {
        year: 2024,
        race: "NHK新人お笑い大賞",
        label: "準優勝",
        result: "準優勝",
      },
      {
        year: 2024,
        race: "今宮こどもえびすマンザイ新人コンクール",
        label: "福笑い大賞",
        result: "優勝",
      },
      {
        year: 2026,
        race: "NHK上方漫才コンテスト",
        label: "本選進出",
        result: "本選",
      },
    ],
    take: "初決勝の2024年は9位。NHK新人お笑い大賞は2年続けて準優勝と、大舞台の「あと一歩」が続いている。結成4年での優勝なら、2003年のフットボールアワーに並ぶ最速タイ。",
  },
  {
    nodeId: "g:yarlens",
    name: "ヤーレンズ",
    agency: "ケイダッシュステージ",
    formed: "2011年",
    lastYear: true,
    count: "4年連続4回目",
    catchCopy: "王者まであと1票だった2023年。ラストイヤー、これが最後の挑戦",
    awards: [
      {
        year: 2024,
        race: "ビートたけし杯「お笑い日本一」",
        label: "優勝",
        result: "優勝",
      },
    ],
    take: "初決勝の2023年は王者の令和ロマンに1票差の準優勝。その後の2年はともに5位で、最終決戦の3組に残れていない。決勝実績はトップクラスで、出場資格の最後の年をどう戦うか。",
  },
  {
    nodeId: "g:y7235",
    name: "豪快キャプテン",
    agency: "吉本興業",
    formed: "2019年",
    lastYear: false,
    count: "2年連続2回目",
    catchCopy: "NHK新人お笑い大賞を獲って乗り込む、今年いちばんの上り調子",
    awards: [
      { year: 2023, race: "ytv漫才新人賞", label: "決勝3位", result: "決勝" },
      { year: 2025, race: "上方漫才大賞", label: "新人賞", result: "優勝" },
      {
        year: 2026,
        race: "NHK上方漫才コンテスト",
        label: "準優勝",
        result: "準優勝",
      },
      { year: 2026, race: "NHK新人お笑い大賞", label: "大賞", result: "優勝" },
    ],
    take: "2023年から4年続けて準決勝以上に進み、初決勝の昨年は6位。2025年の上方漫才大賞新人賞、2026年のNHK新人お笑い大賞と、この1年で結果を積み上げている。報道によると準決勝は大トリでの突破。",
  },
  {
    nodeId: "g:y8101",
    name: "空前メテオ",
    agency: "吉本興業",
    formed: "2019年",
    lastYear: false,
    count: "初",
    catchCopy: "準々決勝止まりから一気に決勝へ。ytv漫才新人賞王者が放つ大穴",
    awards: [
      { year: 2024, race: "ytv漫才新人賞", label: "優勝", result: "優勝" },
    ],
    take: "M-1 は2025年に初めて準々決勝へ進んだばかりで、今年は準決勝も初めて突破した。ytv漫才新人賞を制した実力はあるが、M-1 の大舞台は未知数。初決勝で優勝した例は2015年以降の11大会で6組と珍しくない。",
  },
  {
    nodeId: "g:jinrikisha-m1-42928",
    name: "しんみ",
    agency: "プロダクション人力舎",
    formed: "2026年",
    lastYear: false,
    count: "初",
    catchCopy:
      "結成わずか4か月で決勝へ。元トンツカタン森本×永田敬介、前代未聞の下剋上なるか",
    awards: [
      {
        year: 2019,
        race: "ABCお笑いグランプリ",
        label: "決勝進出",
        result: "決勝",
        prev: "トンツカタン",
      },
      {
        year: 2021,
        race: "NHK新人お笑い大賞",
        label: "決勝進出",
        result: "決勝",
        prev: "トンツカタン",
      },
      {
        year: 2022,
        race: "NHK新人お笑い大賞",
        label: "決勝進出",
        result: "決勝",
        prev: "トンツカタン",
      },
    ],
    take: "トンツカタンの解散（2026年4月）後に結成した、芸歴14年前後の2人によるユニット。永田は別ユニット「コーツ」で2023〜2025年に準々決勝まで進んでいた。別々に活動する芸人のユニットの決勝進出は2020年のおいでやすこがの例がある（同年2位）。",
  },
  {
    nodeId: "g:y4459",
    name: "ダンビラムーチョ",
    agency: "吉本興業",
    formed: "2011年",
    lastYear: true,
    count: "3年ぶり2回目",
    catchCopy: "キングオブコント決勝の二刀流。ラストイヤーにすべてを懸ける",
    awards: [
      {
        year: 2024,
        race: "キングオブコント",
        label: "決勝6位",
        result: "決勝",
      },
      {
        year: 2026,
        race: "ダブルインパクト",
        label: "決勝4位",
        result: "決勝",
      },
    ],
    take: "初決勝の2023年は8位。2024年はキングオブコントで決勝6位、今年はダブルインパクトでも決勝に進んだ。準決勝で敗退した年も多く、M-1 の予選の通過は安定している。今年がラストイヤー。",
  },
  {
    nodeId: "g:y5104",
    name: "ミキ",
    agency: "吉本興業",
    formed: "2012年",
    lastYear: false,
    count: "8年ぶり3回目",
    catchCopy: "8年ぶりの帰還。昨年は敗者復活1票差に泣いた兄弟の逆襲",
    awards: [
      {
        year: 2016,
        race: "NHK上方漫才コンテスト",
        label: "優勝",
        result: "優勝",
      },
      {
        year: 2016,
        race: "ytv漫才新人賞",
        label: "決定戦2位",
        result: "準優勝",
      },
      { year: 2019, race: "上方漫才大賞", label: "新人賞", result: "優勝" },
      { year: 2022, race: "上方漫才大賞", label: "奨励賞", result: "優勝" },
    ],
    take: "M-1 以外の賞レースの実績は9組でいちばん。2018年は敗者復活から4位。昨年は敗者復活戦で1票差に泣いた（報道）。決勝経験はあるが、最後の決勝は8年前で、今の審査員の前では初めてに近い。",
  },
  {
    nodeId: "g:y3262",
    name: "アインシュタイン",
    agency: "吉本興業",
    formed: "2011年",
    lastYear: true,
    count: "初",
    catchCopy: "2年の不参加からの再挑戦。ラストイヤーで掴んだ悲願の初決勝",
    awards: [
      {
        year: 2015,
        race: "NHK新人お笑い大賞",
        label: "決勝進出",
        result: "決勝",
      },
      {
        year: 2016,
        race: "NHK新人お笑い大賞",
        label: "決勝進出",
        result: "決勝",
      },
      {
        year: 2016,
        race: "NHK上方漫才コンテスト",
        label: "決勝進出",
        result: "決勝",
      },
      {
        year: 2017,
        race: "NHK上方漫才コンテスト",
        label: "決勝進出",
        result: "決勝",
      },
      {
        year: 2018,
        race: "NHK上方漫才コンテスト",
        label: "優勝",
        result: "優勝",
      },
      {
        year: 2018,
        race: "NHK新人お笑い大賞",
        label: "決勝進出",
        result: "決勝",
      },
    ],
    take: "準決勝の常連だったが決勝には届かず、2024・2025年は不参加。ラストイヤーの今年、初めて決勝に進んだ。2018年のNHK上方漫才コンテスト優勝など関西の賞レースでの実績は厚い。",
  },
  {
    nodeId: "g:shinkujessica",
    name: "真空ジェシカ",
    agency: "プロダクション人力舎",
    formed: "2011年（2012年とする資料もある）",
    lastYear: null,
    count: "6年連続6回目",
    catchCopy:
      "6年連続決勝、最高3位。悲願の初優勝か、また「無冠の常連」で終わるか",
    awards: [],
    take: "2021年から毎年決勝に進み、順位は6位→5位→5位→3位→4位。決勝実績・予選の安定度は9組で群を抜く。一方で、決勝に5回以上進んだ組が優勝したのは笑い飯（2010年、9回目）だけ。",
  },
]

// 決勝（2026年12月20日）の結果。順位は db.competitionResults にも入れてある
export const RESULT = {
  champion: "g:y7235",
  // 敗者復活戦を勝ち上がった組（準決勝で敗れた21組から1組）
  revival: {
    nodeId: "g:watanabe-4000111",
    name: "ちゃんぴおんず",
    agency: "ワタナベエンターテインメント",
  },
  // ファーストラウンド。出番順、審査員9人の合計点
  firstRound: [
    { nodeId: "g:y8101", score: 833 },
    { nodeId: "g:jinrikisha-m1-42928", score: 813 },
    { nodeId: "g:shinkujessica", score: 862 },
    { nodeId: "g:y3262", score: 849 },
    { nodeId: "g:y9272", score: 822 },
    { nodeId: "g:y5104", score: 840 },
    { nodeId: "g:y7235", score: 858 },
    { nodeId: "g:y4459", score: 827 },
    { nodeId: "g:yarlens", score: 841 },
    { nodeId: "g:watanabe-4000111", score: 867 },
  ],
  // 最終決戦（審査員9人の投票）
  finalVotes: [
    { nodeId: "g:y7235", votes: 6 },
    { nodeId: "g:shinkujessica", votes: 3 },
    { nodeId: "g:watanabe-4000111", votes: 0 },
  ],
}

export const SOURCES: [string, string][] = [
  [
    "『M-1グランプリ2026』優勝は豪快キャプテン【採点＆結果まとめ】（QJWeb）",
    "https://news.yahoo.co.jp/articles/504412eba21e76ba51ea21625961c137be6f336f",
  ],
  [
    "「M-1グランプリ2026」ちゃんぴおんずが敗者復活戦を制して決勝へ（お笑いナタリー）",
    "https://natalie.mu/owarai/news/703884",
  ],
  [
    "M-1グランプリ2026決勝進出者9組が決定（MediaDogs）",
    "https://mediadogs.jp/2026/12/03/m1-grandprix-2026-finalists/",
  ],
  [
    "しんみ、結成4か月で決勝へ（MediaDogs）",
    "https://mediadogs.jp/2026/12/03/shinmi-m1-final/",
  ],
  [
    "「M-1グランプリ2026」ファイナリスト決定（お笑いナタリー）",
    "https://news.yahoo.co.jp/articles/226cd218ce0085a957acbc321bf880f4519107c4",
  ],
  [
    "「M-1」決勝進出9組決定（スポニチアネックス）",
    "https://news.yahoo.co.jp/articles/1ef7b421623f7aa5ef78fa2386b639e76ab2f03c",
  ],
  [
    "【速報】『M-1グランプリ2026』決勝進出者9組が決定!（FANY マガジン）",
    "https://magazine.fany.lol/298694/",
  ],
  [
    "Wikipedia（M-1グランプリ・各コンビの記事。M-1 以外の賞レースの戦績）",
    "https://ja.wikipedia.org/wiki/M-1グランプリ",
  ],
]
