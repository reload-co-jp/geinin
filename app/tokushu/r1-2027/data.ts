// R-1グランプリ2027 の日程と規定。手入力。2026年12月24日に大会公式サイトとカンテレの発表で確認。
// 準々決勝以降の日程・進出者が発表されたら schedule と finalists を直す

export type Round = {
  round: string
  // 予選の日程。未発表なら空
  dates: { place: string; venue: string; when: string }[]
  time: string
  note?: string
}

export const schedule: Round[] = [
  {
    round: "1回戦",
    time: "2分",
    dates: [
      {
        place: "東京",
        venue: "恵比寿・エコー劇場",
        when: "2026年11月2日〜4日",
      },
      {
        place: "東京",
        venue: "シダックスカルチャーホール",
        when: "11月9日〜12日、12月1日〜4日、7日〜11日",
      },
      {
        place: "大阪",
        venue: "扇町ミュージアムキューブ CUBE02",
        when: "11月16日〜21日",
      },
      { place: "東京", venue: "南大塚ホール", when: "12月14日" },
      {
        place: "大阪",
        venue: "インディペンデントシアター2nd",
        when: "12月15日〜17日",
      },
      {
        place: "東京",
        venue: "シアター・アルファ東京",
        when: "12月21日〜25日",
      },
    ],
  },
  {
    round: "2回戦",
    time: "3分",
    note: "シードの芸人はここから出場します。",
    dates: [
      { place: "大阪", venue: "SPACE14", when: "2027年1月7日・8日" },
      { place: "東京", venue: "雷5656会館", when: "1月10日〜14日" },
    ],
  },
  { round: "準々決勝", time: "4分", dates: [] },
  { round: "準決勝", time: "4分", dates: [] },
  {
    round: "決勝",
    time: "4分",
    note: "2027年春に、カンテレ・フジテレビ系の全国ネットで放送予定です。",
    dates: [],
  },
]

// 決勝進出者。発表されたら、出場者の id（p:）か名前を入れる
export const finalists: string[] = []

// 1回戦からの出場がカンテレの記事で紹介された芸人
export const firstRound = [
  "スギちゃん",
  "ニッポンの社長 ケツ",
  "9番街レトロ 京極風斗",
  "9番街レトロ なかむらしゅん",
  "白物屋家電ノ助",
  "ドンデコルテ 小橋",
  "豆鉄砲 ホセ",
  "ドンココ りゅう",
]

export const SOURCES: [string, string][] = [
  ["R-1グランプリ 公式サイト", "https://www.r-1gp.com/"],
  ["カンテレ「みよか」開催決定の記事", "https://miyoca.jp/kantele/4663"],
  ["カンテレ「みよか」1回戦開幕の記事", "https://miyoca.jp/kantele/4962"],
]
