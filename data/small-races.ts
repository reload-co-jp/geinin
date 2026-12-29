// 小さな賞レース（番組内の企画・芸人が仕掛けた大会・単発の大会・若手や事務所の大会）の歴代優勝者。手入力。
// M-1 などの主要な大会（db.competitionResults）とは分け、ランキングや戦績の集計には含めない。
// 2026年12月23日に sources のページで確認した内容

export type SmallRaceKind = "program" | "comedian" | "oneoff" | "newcomer"

export type SmallRaceEdition = {
  // 「第1回」「2022年夏」など、回の呼び方
  label: string
  // 開催年が確認できない回は null
  year: number | null
  // 優勝者。該当者なしの回は空
  winners: string[]
  // true なら winners は1組のユニット、省略時は同時優勝
  unit?: boolean
  note?: string
}

export type SmallRace = {
  id: string
  name: string
  kind: SmallRaceKind
  host: string
  about: string
  status: string
  editions: SmallRaceEdition[]
  sources: [label: string, url: string][]
}

// 優勝者の表示名 → 当サイトの登録 id。登録のない人・組はここに載せない
export const WINNER_IDS: Record<string, string> = {
  "2世代ターボ": "g:sma-n043",
  "浅越ゴエ（ザ・プラン9）": "p:y86",
  "2700": "g:y2721",
  "11月のリサ": "g:y7271",
  Aマッソ: "g:watanabe-4000073",
  COWCOW: "g:y191",
  "NON STYLE": "g:nonstyle",
  R藤本: "p:y3220",
  ZAZY: "p:y6504",
  あなたとネ: "g:y15092",
  アインシュタイン: "g:y3262",
  イチゴ: "g:y9160",
  イノシカチョウ: "g:y9175",
  ウメ: "p:ume",
  エハラマサヒロ: "p:eharamasahiro",
  エビカレンダー: "g:jinrikisha-ebicalendar",
  エレファントジョン: "g:m1-260",
  おおぞらモード: "g:asai-ozoramodo",
  オキシジェン: "g:horipro-com-oxygen",
  オズワルド: "g:y6711",
  おせつときょうた: "g:prime-15tdnoh",
  おちもり: "g:asai-ochimori",
  "お〜い!久馬（ザ・プラン9）": "p:y87",
  かが屋: "g:kagaya",
  かまいたち: "g:y636",
  からし蓮根: "g:y5233",
  ガングリオン: "g:sunmusic-m1-17094",
  クマムシ: "g:watanabe-4000030",
  グラム: "g:maseki-m1-16432",
  クロスバー直撃: "g:kurosubachokugeki",
  ケンドーコバヤシ: "p:y651",
  サスペンダーズ: "g:suspenders",
  さや香: "g:y6046",
  ジェラードン: "g:y3450",
  ジャルジャル: "g:y179",
  シャンプーハット: "g:y110",
  ジュエリー志織: "p:y8920",
  しんや: "p:y8753",
  ストリーク: "g:sutoriku",
  スパイシーガーリック: "g:spicygarlic",
  セルライトスパ: "g:y5084",
  ゼンモンキー: "g:zenmonkey",
  たくろう: "g:y6202",
  "たつろう（LOVE）": "p:y6970",
  タルタル関数: "g:jinrikisha-tarutarukansuu",
  チュランペット: "g:watanabe-4000033",
  とくこ: "p:y3582",
  どぶろっく: "g:doburock",
  とろサーモン: "g:y170",
  ナイツ: "g:knights",
  ななまがり: "g:y3721",
  にしおかすみこ: "p:watanabe-40000021",
  ニッポンの社長: "g:y5141",
  ニューヨーク: "g:y3153",
  ネギゴリラ: "g:negigorilla",
  ハギノリザードマン: "p:haginolizardman",
  "はっぴちゃん。": "p:shochiku-happichan",
  ハナコ: "g:hanako",
  ハマカーン: "g:kdash-hamaka-n",
  ハリウッドザコシショウ: "p:zakoshisho",
  バローズ: "g:jinrikisha-burrows",
  ビスケットブラザーズ: "g:y5997",
  ヒューマン中村: "p:y3374",
  ファイヤーサンダー: "g:firethunder",
  ヘンダーソン: "g:y5191",
  ボルトボルズ: "g:shochiku-boltbols",
  マッハスピード豪速球: "g:machspeed",
  マリア: "g:sunmusic-maria",
  マリーマリー: "g:y8839",
  メンバー: "g:y2906",
  モンスターエンジン: "g:y350",
  "ヤナギブソン（ザ・プラン9）": "p:y88",
  やさしいズ: "g:y3543",
  ラニーノーズ: "g:y5185",
  ルシファー吉岡: "p:luciferyoshioka",
  レーズンダイナマイト: "g:titan-raisindynamite",
  ロケット団: "g:grape-rocket-dan",
  ロッチ: "g:rocchi",
  ロングコートダディ: "g:y5217",
  わらふぢなるお: "g:warafujinaruo",
  や団: "g:yadan",
  阿佐ヶ谷姉妹: "g:asagayashimai",
  永野: "p:grape-nagano",
  横澤夏子: "p:y3394",
  岡田直子: "p:y3352",
  "俵山峻（スクールゾーン）": "p:y4439",
  駆け抜けて軽トラ: "g:kakenuketekeitora",
  笑い飯: "g:y95",
  笑撃戦隊: "g:shougekisentai",
  街裏ぴんく: "p:machiurapink",
  華山: "g:y5979",
  "宮下兼史鷹（宮下草薙）": "g:miyashitakusanagi",
  "宮田陽・昇": "p:maseki-36",
  金の国: "g:watanabe-4000104",
  金魚番長: "g:y7034",
  "くっきー!（野性爆弾）": "p:y156",
  "くるま（令和ロマン）": "g:reiwaroman",
  空気階段: "g:y4656",
  見取り図: "g:y2876",
  "檜原洋平（ママタルト）": "p:sunmusic-mamatarte-1",
  紺野ぶるま: "p:konnoburuma",
  "若林正恭（オードリー）": "p:wakabayashi",
  手賀沼ジュン: "p:teganumajun",
  "初瀬悠太（ななまがり）": "p:y3723",
  春組織: "g:maseki-m1-9676",
  "市川刺身（そいつどいつ）": "p:y6797",
  "渡辺隆（錦鯉）": "p:sma-n042-2",
  湘南デストラーデ: "g:asai-shonandestrade",
  松浦景子: "p:y6073",
  "森下直人（ななまがり）": "p:y3722",
  森田まりこ: "p:y3364",
  真空ジェシカ: "g:shinkujessica",
  尼神インター: "g:amakointer",
  世間知らズ: "g:y6589",
  清川雄司: "p:y8670",
  "西田幸治（笑い飯）": "p:y96",
  "川原克己（天竺鼠）": "p:kawaharakatsumi",
  "川北茂澄（真空ジェシカ）": "p:jinrikisha-shinkujessica-1",
  千原ジュニア: "p:y20",
  "前田龍二（シモリュウ）": "p:y6155",
  粗品: "p:soshina",
  "竹若元博（バッファロー吾郎）": "p:y109",
  中山功太: "p:y658",
  "田中卓志（アンガールズ）": "p:watanabe-3000004-2",
  "都留拓也（ラパルフェ）": "p:tsurutakuya",
  "堂前透（ロングコートダディ）": "p:y5218",
  豆鉄砲: "g:watanabe-4000113",
  南野やじ: "p:minaminoyaji",
  破壊ありがとう: "g:ashd-m1-24766",
  "博多大吉（博多華丸・大吉）": "p:y215",
  馬と魚: "p:umatosakana",
  野田ちゃん: "p:sma-10058-2",
  "野田クリスタル（マヂカルラブリー）": "p:y2773",
  友近: "p:y718",
  令和ロマン: "g:reiwaroman",
  令和喜多みな実: "g:reiwakitaminami",
  今井らいぱち: "p:y8388",
  和牛: "g:wagyu",
  藤崎マーケット: "g:y294",
}

const wiki = (title: string): [string, string] => [
  `Wikipedia「${title}」`,
  `https://ja.wikipedia.org/wiki/${encodeURIComponent(title)}`,
]

// 年ごとに1回ずつの大会。[年, 優勝者] を並べる
const yearly = (rows: [number, ...string[]][]): SmallRaceEdition[] =>
  rows.map(([year, ...winners]) => ({ label: `${year}年`, year, winners }))

// 「第n回」で数える大会。[年, 優勝者] を第1回から並べる
const numbered = (rows: [number | null, ...string[]][]): SmallRaceEdition[] =>
  rows.map(([year, ...winners], i) => ({
    label: `第${i + 1}回`,
    year,
    winners,
  }))

export const smallRaces: SmallRace[] = [
  {
    id: "30-1",
    name: "30-1グランプリ",
    kind: "program",
    host: "TBS系「水曜日のダウンタウン」",
    about:
      "30秒以内のネタでNo.1を決める大会。40組が5つのブロックに分かれて戦い、勝ち上がった組が決勝で2本目のネタを披露します。",
    status: "2021年から毎年開催",
    editions: yearly([
      [2021, "ニッポンの社長"],
      [2022, "ジェラードン"],
      [2023, "オキシジェン"],
      [2024, "ななまがり"],
      [2025, "永野"],
      [2026, "ななまがり"],
    ]),
    sources: [
      wiki("水曜日のダウンタウン"),
      ["お笑い主要データまとめ", "https://gmmtea.github.io/owarai-data/w30/"],
      [
        "ディレイマニア（2022年の結果）",
        "https://delaymania.com/202204/entame/30-1-gp-2022/",
      ],
    ],
  },
  {
    id: "kaeuta",
    name: "替え歌最強トーナメント",
    kind: "program",
    host: "TBS系「水曜日のダウンタウン」",
    about:
      "8組が替え歌で1対1の勝負をするトーナメント。審査するのは小学生、後期高齢者、プロレスラーなど、毎回異なる属性の約50人です。",
    status: "2014年に始まり、2016年から毎年開催",
    editions: numbered([
      [2014, "どぶろっく"],
      [2016, "クマムシ"],
      [2017, "エハラマサヒロ"],
      [2018, "ハリウッドザコシショウ"],
      [2019, "阿佐ヶ谷姉妹"],
      [2020, "ハリウッドザコシショウ"],
      [2021, "ハリウッドザコシショウ"],
      [2022, "嘉門タツオ"],
      [2023, "くっきー!（野性爆弾）"],
      [2024, "ダンカン"],
      [2025, "ハリウッドザコシショウ"],
      [2026, "ハリウッドザコシショウ"],
    ]),
    sources: [
      wiki("水曜日のダウンタウン"),
      [
        "つぶログ（全12大会の結果）",
        "https://uniquerui.com/tblog/suidau-kaeuta-history/",
      ],
    ],
  },
  {
    id: "suberi-1",
    name: "スベリ-1GP",
    kind: "program",
    host: "TBS系「水曜日のダウンタウン」",
    about:
      "いちばんウケない芸人を決める大会。地下芸人の事情に詳しい8組が、芸歴16年以上の芸人を1人ずつ推薦しました。出場者には、大会の趣旨が伏せられていました。",
    status: "2023年12月に2週にわたって放送",
    editions: [
      {
        label: "2023年",
        year: 2023,
        winners: ["エンジンコータロー"],
        note: "モグライダーが推薦",
      },
    ],
    sources: [
      wiki("水曜日のダウンタウン"),
      ["日刊SPA!（優勝者へのインタビュー）", "https://nikkan-spa.jp/1968193"],
      ["水曜日のダウンタウン公式「説.jp」", "https://setsu.jp/s1402/"],
    ],
  },
  {
    id: "yama-1",
    name: "山-1グランプリ",
    kind: "program",
    host: "日本テレビ系「ダウンタウンのガキの使いやあらへんで!」",
    about:
      "ブレイク前の芸人がネタを競う、年明けの恒例企画。優勝者は月亭方正（旧芸名: 山崎邦正）が1人で決めます。",
    status: "2007年から毎年開催",
    editions: numbered([
      [2007, "にしおかすみこ"],
      [2008, "エハラマサヒロ"],
      [2009, "永野"],
      [2010, "南野やじ"],
      [2011, "ウメ"],
      [2012, "森田まりこ"],
      [2013, "尼神インター"],
      [2014, "馬と魚"],
      [2015, "とくこ"],
      [2016, "ZAZY"],
      [2017, "ピケ"],
      [2018, "世間知らズ"],
      [2019, "コンパス"],
      [2020, "や団"],
      [2021, "11月のリサ"],
      [2022, "はっぴちゃん。"],
      [2023, "マリーマリー", "セルライトスパ"],
      [2024, "松浦景子"],
      [2025, "レーズンダイナマイト"],
      [2026, "ジュエリー志織"],
    ]),
    sources: [
      [
        "menslog（第1〜20回の一覧）",
        "https://menslog.net/2021/01/29/yama1-successive-winners/",
      ],
      [
        "デイリースポーツ（第18回）",
        "https://www.daily.co.jp/gossip/2024/02/13/0017326631.shtml",
      ],
    ],
  },
  {
    id: "zao",
    name: "グランド座王決定戦",
    kind: "program",
    host: "関西テレビ「千原ジュニアの座王」",
    about:
      "大喜利、モノボケ、ギャグなど、その場で決まるお題で1対1の勝負をする番組のチャンピオン大会。それまでの「座王」獲得者が集まります。",
    status: "2018年から、およそ半年から1年に1回開催",
    editions: (
      [
        ["2018年3月", 2018, "西田幸治（笑い飯）"],
        ["2018年8月", 2018, "川原克己（天竺鼠）"],
        ["2019年3月", 2019, "西田幸治（笑い飯）"],
        ["2019年10月", 2019, "西田幸治（笑い飯）"],
        ["2020年11月", 2020, "R藤本"],
        ["2021年4月", 2021, "浅越ゴエ（ザ・プラン9）"],
        ["2022年3月", 2022, "堂前透（ロングコートダディ）"],
        ["2022年9月", 2022, "西田幸治（笑い飯）"],
        ["2023年4月", 2023, "渡辺隆（錦鯉）"],
        ["2023年10月", 2023, "R藤本"],
        ["2024年7月", 2024, "初瀬悠太（ななまがり）"],
        ["2025年5月", 2025, "ルシファー吉岡"],
        ["2026年2月", 2026, "森下直人（ななまがり）"],
      ] as [string, number, string][]
    ).map(([label, year, winner]) => ({ label, year, winners: [winner] })),
    sources: [wiki("千原ジュニアの座王")],
  },
  {
    id: "allzatsu",
    name: "オールザッツ漫才 ネタバトル",
    kind: "program",
    host: "毎日放送「オールザッツ漫才」",
    about:
      "年末深夜に約5時間続く生放送の中で、若手が短いネタを競うトーナメント。関西の若手にとって登竜門のひとつです。",
    status: "1996年に開始。開催のない年もあり",
    editions: [
      ...yearly([
        [1996, "シャンプーハット"],
        [1997, "スミス夫人"],
        [2001, "ケンドーコバヤシ"],
        [2002, "笑い飯"],
        [2003, "友近"],
        [2005, "ストリーク"],
        [2006, "とろサーモン"],
        [2007, "モンスターエンジン"],
        [2008, "ジャルジャル"],
        [2009, "藤崎マーケット"],
        [2010, "2700"],
        [2011, "アインシュタイン"],
        [2012, "粗品"],
        [2013, "和牛"],
        [2014, "アインシュタイン"],
        [2015, "尼神インター"],
        [2016, "クロスバー直撃"],
        [2018, "見取り図"],
        [2019, "令和喜多みな実"],
        [2020, "今井らいぱち"],
        [2021, "ヘンダーソン"],
      ]),
      { label: "2022年夏", year: 2022, winners: ["ロングコートダディ"] },
      { label: "2022年", year: 2022, winners: ["イノシカチョウ"] },
      { label: "2023年夏", year: 2023, winners: ["ビスケットブラザーズ"] },
      { label: "2023年", year: 2023, winners: ["セルライトスパ"] },
      ...yearly([
        [2024, "からし蓮根"],
        [2025, "たくろう"],
        [2026, "華山"],
      ]),
    ],
    sources: [wiki("オールザッツ漫才")],
  },
  {
    id: "komakasugi",
    name: "ザ・細かすぎて伝わらないモノマネ",
    kind: "program",
    host: "フジテレビ系",
    about:
      "「とんねるずのみなさんのおかげでした」の人気企画を引き継いだ特番。ネタの途中で床が抜け、演者が落ちていくモノマネの大会です。",
    status: "2018年11月から2024年12月の第9回までを掲載",
    editions: [
      ...numbered([
        [2018, "たつろう（LOVE）"],
        [2019, "駆け抜けて軽トラ"],
        [2020, "岡田直子"],
        [2021, "俵山峻（スクールゾーン）"],
      ]),
      {
        label: "第5回",
        year: 2022,
        winners: ["都留拓也（ラパルフェ）", "はじめ（ふくらすずめ）"],
        unit: true,
      },
      { label: "第6回", year: 2023, winners: ["ハギノリザードマン"] },
      { label: "第7回", year: 2023, winners: ["横澤夏子"] },
      { label: "第8回", year: 2024, winners: ["市川刺身（そいつどいつ）"] },
      { label: "第9回", year: 2024, winners: ["ボルトボルズ"] },
    ],
    sources: [wiki("博士と助手〜細かすぎて伝わらないモノマネ選手権〜")],
  },
  {
    id: "tsukkomiman",
    name: "ツッコミマン",
    kind: "comedian",
    host: "粗品（YouTubeチャンネル「粗品のロケ」）",
    about:
      "霜降り明星・粗品が主催し、いちばん面白いツッコミ芸人を決める大会。2026年にはテレビ番組「ツッコミスター」へ発展しました。",
    status: "2024年12月から配信",
    editions: yearly([
      [2024, "前田龍二（シモリュウ）"],
      [2025, "檜原洋平（ママタルト）"],
    ]),
    sources: [
      [
        "ライブドアニュース（2025年の告知）",
        "https://news.livedoor.com/topics/detail/30217728/",
      ],
      wiki("ツッコミスター"),
      wiki("ママタルト"),
      [
        "ピクシブ百科事典「ツッコミマン」",
        "https://dic.pixiv.net/a/%E3%83%84%E3%83%83%E3%82%B3%E3%83%9F%E3%83%9E%E3%83%B3",
      ],
    ],
  },
  {
    id: "tsukkomistar",
    name: "ツッコミスター",
    kind: "comedian",
    host: "フジテレビ系（MC・審査: 粗品）",
    about:
      "「ツッコミマン」を原案にした特番。粗品が出場者の選定やお題の方向性にも関わり、審査も1人で務めます。初回は12人が出場しました。",
    status: "第2弾は2026年12月31日に放送予定",
    editions: [
      {
        label: "2026年5月",
        year: 2026,
        winners: ["檜原洋平（ママタルト）"],
        note: "決勝の相手はワキユウタ（ゼロカラン）",
      },
    ],
    sources: [
      wiki("ツッコミスター"),
      [
        "ラリー遠田（Yahoo!ニュース エキスパート）",
        "https://news.yahoo.co.jp/expert/articles/65bf6465fd99964b36a21dcafa990cbb14383fa0",
      ],
      [
        "お笑いナタリー（大晦日の放送）",
        "https://news.yahoo.co.jp/articles/cafccce18102e807e5cda8c6cdec4c44888c0030",
      ],
    ],
  },
  {
    id: "soshina-game",
    name: "粗品ゲーム",
    kind: "comedian",
    host: "フジテレビ系「FNS27時間テレビ」（MC: 粗品）",
    about:
      "粗品が考えたクイズや大喜利に、3人1組の12チームが挑んだ深夜企画。優勝賞金100万円は粗品の自腹でした。",
    status: "2024年7月に1回開催",
    editions: [
      {
        label: "2024年",
        year: 2024,
        winners: ["令和ロマン", "しんや"],
        unit: true,
        note: "チーム吉本として出場",
      },
    ],
    sources: [
      wiki("FNS27時間テレビ (2024年)"),
      ["TV LIFE（出場者の発表）", "https://www.tvlife.jp/variety/715087"],
    ],
  },
  {
    id: "dynamite-kansai",
    name: "ダイナマイト関西",
    kind: "comedian",
    host: "吉本興業（プロデュース: バッファロー吾郎）",
    about:
      "1対1で戦う大喜利の大会。100人ほどのライブハウスから始まり、2003年には大阪府立体育会館に4500人以上を集めました。優勝しても賞金はなく、贈られるのはベルトなどの名誉の品です。",
    status: "1999年に開始。2016年の大会までを掲載",
    editions: [
      ...numbered([
        [1999, "竹若元博（バッファロー吾郎）"],
        [2000, "ケンドーコバヤシ"],
        [2000, "ケンドーコバヤシ"],
        [2000, "お〜い!久馬（ザ・プラン9）"],
        [2001, "お〜い!久馬（ザ・プラン9）"],
        [2002, "千原ジュニア"],
      ]),
      {
        label: "第7回",
        year: 2002,
        winners: [],
        note: "ワンマッチ制のため優勝者なし",
      },
      {
        label: "第8回",
        year: 2002,
        winners: ["竹若元博（バッファロー吾郎）"],
      },
      { label: "第9回", year: 2003, winners: ["ヤナギブソン（ザ・プラン9）"] },
      {
        label: "第10回",
        year: 2003,
        winners: ["竹若元博（バッファロー吾郎）"],
      },
      { label: "第11回", year: 2005, winners: ["ケンドーコバヤシ"] },
      {
        label: "第12回",
        year: 2005,
        winners: ["竹若元博（バッファロー吾郎）"],
      },
      { label: "第13回", year: 2006, winners: ["西田幸治（笑い飯）"] },
      { label: "第14回", year: 2008, winners: ["ケンドーコバヤシ"] },
      {
        label: "2010 first",
        year: 2010,
        winners: ["若林正恭（オードリー）"],
      },
      {
        label: "2010 second",
        year: 2010,
        winners: ["博多大吉（博多華丸・大吉）"],
      },
      {
        label: "2010 third",
        year: 2010,
        winners: ["上田誠（ヨーロッパ企画）"],
        note: "脚本家・演出家",
      },
      { label: "2010 fourth", year: 2010, winners: ["ケンドーコバヤシ"] },
      { label: "2014", year: 2014, winners: ["飯尾和樹（ずん）"] },
      {
        label: "2015",
        year: 2016,
        winners: ["ケイダッシュステージ"],
        note: "事務所対抗の団体戦。決勝は2016年1月",
      },
      {
        label: "2016",
        year: 2016,
        winners: ["博多大吉（博多華丸・大吉）"],
      },
    ],
    sources: [wiki("ダイナマイト関西 (お笑いイベント)")],
  },
  {
    id: "s-1",
    name: "S-1グランドチャンピオン",
    kind: "oneoff",
    host: "ソフトバンクモバイル（日本テレビ系で放送）",
    about:
      "携帯電話に配信されるネタ動画に投票する「S-1バトル」の年間王者決定戦。優勝賞金は1億円で、NON STYLEは27万票あまりを集めました。",
    status:
      "2010年に1回開催。2011年は東日本大震災の影響で中止になり、S-1バトルも同年7月に終了",
    editions: yearly([[2010, "NON STYLE"]]),
    sources: [
      ["オリコンニュース", "https://www.oricon.co.jp/news/74488/full/"],
      wiki("S-1バトル"),
    ],
  },
  {
    id: "r-1-classic",
    name: "R-1ぐらんぷりクラシック",
    kind: "oneoff",
    host: "R-1グランプリの関連イベント",
    about:
      "R-1が2021年に出場資格を芸歴10年以内へ変えたのを受けて開かれた、芸歴11年以上の大会。過去に準決勝以上へ進んだ芸人が出場しました。",
    status: "2021年3月に開催",
    editions: yearly([[2021, "ヒューマン中村"]]),
    sources: [
      [
        "オリコンニュース（35人の出演者）",
        "https://www.oricon.co.jp/news/2186517/full/",
      ],
      ["TVガイドWeb", "https://www.tvguide.or.jp/news/news-714495/"],
      ["WEBザテレビジョン", "https://thetv.jp/news/detail/1023376/"],
    ],
  },
  {
    id: "golden-combi",
    name: "最強新コンビ決定戦 THEゴールデンコンビ",
    kind: "oneoff",
    host: "Prime Video",
    about:
      "人気芸人がこの日だけの相方を指名し、即興コントで勝ち残りを争う配信番組。優勝賞金は1000万円です。",
    status: "2024年、2025年に配信",
    editions: [
      {
        label: "2024年",
        year: 2024,
        winners: ["くるま（令和ロマン）", "野田クリスタル（マヂカルラブリー）"],
        unit: true,
        note: "5回戦で敗退し、敗者復活から優勝",
      },
      {
        label: "2025年",
        year: 2025,
        winners: ["田中卓志（アンガールズ）", "川北茂澄（真空ジェシカ）"],
        unit: true,
      },
    ],
    sources: [
      wiki("最強新コンビ決定戦 THEゴールデンコンビ"),
      [
        "マイナビニュース（2代目王者）",
        "https://news.mynavi.jp/article/20251222-tanaka_kawakita/",
      ],
    ],
  },
  {
    id: "one-chance",
    name: "ONE CHANCE",
    kind: "oneoff",
    host: "TBS系",
    about:
      "漫才の王者9人が、賞レース無冠の漫才師を1組ずつ推薦する大会。ネタとトークを見た観客150人の投票で決まります。",
    status: "2026年5月に初開催",
    editions: [
      {
        label: "2026年",
        year: 2026,
        winners: ["イチゴ"],
        note: "野田クリスタルが推薦",
      },
    ],
    sources: [
      [
        "エンタメ＆謎解きGAME魂（全ブロックの結果）",
        "https://gametamashii.com/one-chance-2026/",
      ],
    ],
  },
  {
    id: "mandan",
    name: "MBSラジオ漫談王決定戦",
    kind: "oneoff",
    host: "MBSラジオ",
    about:
      "声だけで審査する、ラジオ発の漫談の大会。1256人が参加し、決勝ではアマチュアで17歳の高校生・藤原花和もファイナルステージに残りました。",
    status: "2026年9月に初開催",
    editions: yearly([[2026, "宮下兼史鷹（宮下草薙）"]]),
    sources: [["FANYマガジン", "https://magazine.fany.lol/290816/"]],
  },
  {
    id: "the-money",
    name: "THE MONEY 〜お金ネタNo.1決定戦〜",
    kind: "oneoff",
    host: "マネーフォワードホーム",
    about:
      "お金をテーマにしたネタ限定の大会。決勝は「お金のEXPO 2026」の会場で9組が争い、グラムが1円玉の原価を題材にした掛け合いで優勝しました。優勝賞金は300万円です。",
    status: "2026年11月に初開催",
    editions: yearly([[2026, "グラム"]]),
    sources: [
      [
        "オリコン（開催の発表）",
        "https://www.oricon.co.jp/pressrelease/3017691/",
      ],
      [
        "マネーフォワードの発表（@DIME掲載）",
        "https://dime.jp/company_news/detail/?pr=2780139",
      ],
    ],
  },
  {
    id: "bakabakuhai",
    name: "バカ爆杯",
    kind: "newcomer",
    host: "プロダクション人力舎",
    about:
      "若手ライブ「バカ爆走!」の中で開かれる、芸歴5年目以下のNo.1決定戦。第6回の優勝賞金は30万円でした。",
    status: "第7回の予選を開催中（2026年12月時点）",
    editions: numbered([
      [2020, "ネギゴリラ"],
      [2022, "スパイシーガーリック"],
      [2023, "バローズ"],
      [2024, "バローズ"],
      [2025, "タルタル関数"],
      [2026, "エビカレンダー"],
    ]),
    sources: [
      wiki("バカ爆走!"),
      [
        "お笑いナタリー（第5回と歴代優勝者）",
        "https://natalie.mu/owarai/news/619041",
      ],
      ["お笑いナタリー（第6回）", "https://natalie.mu/owarai/news/670053"],
      ["プロダクション人力舎", "https://www.p-jinriki.com/talent/ebicalendar/"],
    ],
  },
  {
    id: "watanabe",
    name: "ワタナベお笑いNo.1決定戦",
    kind: "newcomer",
    host: "ワタナベエンターテインメント（ABEMAで配信）",
    about:
      "ワタナベエンターテインメントの芸人を中心にしたネタの大会。2021年からはフリーやアマチュアの学生芸人も参加できるようになりました。若手だけでなく、ロッチやアンガールズなど実績のある組も出場してきました。",
    status: "2016年から毎年開催",
    editions: yearly([
      [2016, "笑撃戦隊"],
      [2017, "ロッチ"],
      [2018, "ハナコ"],
      [2019, "ハナコ"],
      [2020, "はなしょー"],
      [2021, "ゼンモンキー"],
      [2022, "チュランペット"],
      [2023, "豆鉄砲"],
      [2024, "Aマッソ"],
      [2025, "金の国"],
      [2026, "ファイヤーサンダー"],
    ]),
    sources: [
      wiki("ワタナベエンターテインメント"),
      [
        "オリコンニュース（2026年）",
        "https://www.oricon.co.jp/news/2442112/full/",
      ],
    ],
  },
  {
    id: "manzai-shinjin",
    name: "漫才新人大賞",
    kind: "newcomer",
    host: "漫才協会",
    about:
      "東京の漫才の技芸向上と継承を目的にしたコンクール。大賞の基準に届く組がいなければ「該当者なし」になります。第6回から第14回までは協会に所属しない芸人も出場できました。",
    status: "2002年に開始。直近は2026年の第24回",
    editions: (
      [
        "ロケット団",
        "ナイツ",
        "",
        "宮田陽・昇",
        "",
        "ホンキートンク",
        "",
        "ハマカーン",
        "エレファントジョン",
        "コンパス",
        "カントリーズ",
        "S×L",
        "母心",
        "湘南デストラーデ",
        "オキシジェン",
        "ゴールドハンマー",
        "おちもり",
        "おせつときょうた",
        "マリア",
        "春組織",
        "ミーナ",
        "わらふぢなるお",
        "2世代ターボ",
        "マッハスピード豪速球",
      ] as const
    ).map((winner, i) => ({
      label: `第${i + 1}回`,
      // 開催年が出典に明記されている回だけ入れる
      year: { 1: 2002, 15: 2016, 19: 2020, 24: 2026 }[i + 1] ?? null,
      winners: winner ? [winner] : [],
      ...(winner ? {} : { note: "大賞は該当者なし" }),
    })),
    sources: [wiki("漫才新人大賞")],
  },
  {
    id: "laughter-night",
    name: "マイナビ Laughter Night チャンピオンLIVE",
    kind: "newcomer",
    host: "TBSラジオ",
    about:
      "若手のネタを放送するラジオ番組の年間王者決定戦。月間チャンピオンが集まり、優勝すると冠特番を担当できます。",
    status: "2015年から毎年開催",
    editions: yearly([
      [2015, "ニューヨーク"],
      [2016, "空気階段"],
      [2017, "空気階段"],
      [2018, "やさしいズ"],
      [2019, "真空ジェシカ"],
      [2020, "オズワルド"],
      [2021, "金の国"],
      [2022, "サスペンダーズ"],
      [2023, "金魚番長"],
      [2024, "かが屋"],
      [2025, "おおぞらモード"],
      [2026, "破壊ありがとう"],
    ]),
    sources: [wiki("マイナビ Laughter Night")],
  },
  {
    id: "under5",
    name: "UNDER5 AWARD",
    kind: "newcomer",
    host: "吉本興業",
    about:
      "芸歴5年以内なら、事務所もプロ・アマチュアも問わない大会。2025年はアマチュアとして出場したあなたとネが優勝しました。",
    status: "2023年から2025年までの3回を掲載",
    editions: numbered([
      [2023, "金魚番長"],
      [2024, "清川雄司"],
      [2025, "あなたとネ"],
    ]),
    sources: [
      wiki("UNDER5 AWARD"),
      ["FANYマガジン（2025年）", "https://magazine.fany.lol/235204/"],
    ],
  },
  {
    id: "under25",
    name: "UNDER 25 OWARAI CHAMPIONSHIP",
    kind: "newcomer",
    host: "ニッポン放送・SLUSH-PILE.",
    about:
      "25歳以下のお笑いコンテスト。優勝者には賞金25万円と、ニッポン放送のラジオ番組への出演権などが贈られました。",
    status: "2023年と2024年に開催",
    editions: numbered([
      [2023, "えびしゃ"],
      [2024, "ガングリオン"],
    ]),
    sources: [wiki("UNDER 25 OWARAI CHAMPIONSHIP")],
  },
  {
    id: "be-1",
    name: "Be-1グランプリ",
    kind: "newcomer",
    host: "うすくら屋",
    about:
      "R-1に出場できなくなった、芸歴11年以上のピン芸人のための大会。「Be」はBeing（存在）に由来します。",
    status: "2021年から2023年まで開催。R-1の芸歴制限の撤廃を受け、以降は延期",
    editions: numbered([
      [2021, "野田ちゃん"],
      [2022, "街裏ぴんく"],
      [2023, "紺野ぶるま"],
    ]),
    sources: [
      ["東スポWEB（第1回）", "https://www.tokyo-sports.co.jp/articles/-/5138"],
      wiki("Be-1グランプリ"),
    ],
  },
  {
    id: "utaneta",
    name: "歌ネタ王決定戦",
    kind: "newcomer",
    host: "毎日放送",
    about:
      "歌や音楽を使ったネタの日本一を決める大会。1000組以上が参加した年も多く、2015年は2組が同時に優勝しました。",
    status: "2013年から2021年まで開催",
    editions: numbered([
      [2013, "すち子&真也"],
      [2014, "手賀沼ジュン"],
      [2015, "中山功太", "COWCOW"],
      [2016, "かまいたち"],
      [2017, "藤崎マーケット"],
      [2018, "メンバー"],
      [2019, "ラニーノーズ"],
      [2020, "さや香"],
      [2021, "ZAZY"],
    ]),
    sources: [wiki("歌ネタ王決定戦")],
  },
]
