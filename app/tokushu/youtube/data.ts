// YouTubeで活躍する芸人（特集記事）。開設の経緯・企画・節目を1件ずつ書く。
// 登録者数は書き込まず、ランキングと同じ取得データから出す（順位は /ranking/youtube/ に任せる）
import { byUrl, fetchedAt, man, millions } from "@/app/ranking/youtube/model"
import type { Entry, Feature } from "@/app/tokushu/feature"

const natalie = (id: number): [string, string] => [
  "お笑いナタリー",
  `https://natalie.mu/owarai/news/${id}`,
]

const [year, month, day] = fetchedAt.split("-").map(Number)
const asOf = `${year}年${month}月${day}日`

const channelOf = (id: string) => {
  const c = byUrl.get(`https://www.youtube.com/channel/${id}`)
  if (!c) throw new Error(`YouTube特集のチャンネルが未取得: ${id}`)
  return c
}
const subscribers = (id: string) => man(channelOf(id).subscribers)

// id: チャンネルの id。when: 開設などの時期
const entry = (
  id: string,
  name: string,
  who: string[],
  when: string,
  body: string,
  sources: [string, string][]
): Entry => ({
  name,
  who,
  meta: [`登録者${subscribers(id)}万人`, when].filter(Boolean).join(" / "),
  body,
  sources: [...sources, ["YouTubeチャンネル", channelOf(id).url]],
})

const bySubscribers = (entries: Entry[]) => {
  const count = (e: Entry) => byUrl.get(e.sources.at(-1)![1])!.subscribers
  return entries.toSorted((a, b) => count(b) - count(a))
}

const NAKATA = "UCFo4kqllbcQ4nV83WCyraiw"
const GERARDON = "UCRaaCxSF8nEpfG3ZHesXKxw"
const NEWYORK = "UCS17iKEInkBuHkxtEcCnTTQ"

export const feature: Feature = {
  href: "/tokushu/youtube/",
  title:
    "YouTubeで活躍するお笑い芸人まとめ｜開設の経緯と人気企画、100万人突破の記録",
  label: "YouTubeで活躍する芸人",
  description:
    "YouTubeで活躍するお笑い芸人のチャンネルを、開設の経緯や人気企画とともに紹介。芸人引退を懸けたカジサック、9日で100万人を超えた江頭2:50、コントを毎日公開するジャルジャル、ゲーム実況の狩野英孝、海外で人気のウエスPまで、ジャンル別にまとめました。",
  published: "2026-12-30",
  lead: "芸人引退を懸けた挑戦、毎日1本のコント、趣味を突き詰めた動画、言葉の要らない芸。YouTubeを主戦場の1つにした芸人たちのチャンネルを、始まりの経緯と節目の記録からたどります。",
  points: [
    `登録者100万人以上の芸人のチャンネルは${millions.length}（${asOf}時点、当サイト調べ）。最多は中田敦彦の${subscribers(NAKATA)}万人`,
    "カジサックは「2019年末までに100万人に届かなければ芸人引退」と宣言して2018年10月に開設し、約9か月で達成した",
    "江頭2:50の「エガちゃんねる」は、動画の投稿開始から9日間で登録者100万人を超えた",
  ],
  sections: [
    {
      id: "pioneers",
      title: "芸人YouTuberの流れを作った4人",
      lead: "チャンネルを開設した順です。",
      entries: [
        entry(
          "UC642pLj4GXSj-0Ybdx3ytmA",
          "カジサック",
          ["p:y9923"],
          "2018年10月1日開設",
          "キングコング・梶原雄太が「カジサック」の名義で始めた。2019年末までに登録者100万人に届かなければ芸人を引退すると宣言し、賛否を集めながらも2か月たたずに50万人、2019年7月に100万人を達成。「芸人やめなくて済んでよかった」とコメントした。",
          [natalie(301962), natalie(339436)]
        ),
        entry(
          NAKATA,
          "中田敦彦のYouTube大学",
          ["p:nakataatsuhiko"],
          "2019年4月開設",
          "歴史や経済などを講義の形で解説する“学べる動画”で、開設から約5か月で100万人を突破した。始めるきっかけには、先に成功していた梶原の勧めが大きかったと報じられている。",
          [
            [
              "AdverTimes.",
              "https://www.advertimes.com/20190926/article299206/",
            ],
            ["ABEMA TIMES", "https://times.abema.tv/articles/-/7032668"],
            ["現代ビジネス", "https://gendai.media/articles/-/86411"],
          ]
        ),
        entry(
          "UCL6JY2DXJNDOIqCP1CRADng",
          "エガちゃんねる",
          ["p:egashira250"],
          "2020年2月1日開設",
          "投稿開始から9日間で100万人、74日で200万人を突破。200万人の瞬間はスタッフの「ブリーフ団」だけで生配信し、本人は家で寝ていた。ライブイベント「エガフェス」は2022年と2024年に開かれ、2026年は初の屋外会場での開催を発表。ビールやポテトチップスなど企業との共同企画もある。",
          [
            [
              "日刊ゲンダイDIGITAL",
              "https://www.nikkan-gendai.com/articles/view/geino/269021",
            ],
            natalie(375661),
            natalie(654932),
            natalie(641852),
            natalie(559898),
          ]
        ),
        entry(
          "UCbXUEjBdbrn4BEbLSKJuSpw",
          "貴ちゃんねるず",
          ["p:ishibashitakaaki"],
          "2020年6月19日開設",
          "仕掛け人は「とんねるずのみなさんのおかげでした」の演出を担当したマッコイ斉藤と報じられた。開設から10日で登録者は47万人を超え、最初の3本はいずれも120万回以上再生された。",
          [
            [
              "日刊ゲンダイDIGITAL",
              "https://www.nikkan-gendai.com/articles/view/geino/275326",
            ],
          ]
        ),
      ],
    },
    {
      id: "conte",
      title: "ネタ・コントで人気のチャンネル",
      lead: "登録者の多い順です。",
      entries: bySubscribers([
        entry(
          "UChwgNUWPM-ksOP3BbfQHS5Q",
          "ジャルジャルタワー",
          ["g:y179"],
          "2018年2月15日に企画開始",
          "「○○な奴」と題したコントを毎日1本ずつ公開し、1本ごとにタワーが1階高くなるという設定。全8000本を公開し終えるのは2039年の予定で、2023年5月に2000階へ到達した。2020年8月には「奴」たちの日常を見せる別チャンネル「ジャルジャルアイランド」も開いた。",
          [natalie(269530), natalie(526937), natalie(390292)]
        ),
        entry(
          "UCpCesuCH4UxIcy65gSrC0Pw",
          "チョコレートプラネット チャンネル",
          ["g:y2667"],
          "",
          "ゲストも巻き込む「悪い顔選手権」はカプセルトイにもなった。瑛人をもとにした「瑛肩」など、動画で生まれた架空のアーティストだけが出演するフェス「CHOCO FES」も開いている。",
          [natalie(487143), natalie(543478)]
        ),
        entry(
          GERARDON,
          "ジェラードンチャンネル",
          ["g:y3450"],
          "",
          `癖の強い架空の芸人になりきるシリーズなどを公開。2026年10月にキングオブコントで優勝すると、決勝のネタ「マジックバー」を別の視点から撮った動画も出した。2026年7月に174万人と紹介された登録者は、${asOf}時点で${subscribers(GERARDON)}万人になっている。`,
          [natalie(658212), natalie(696848), natalie(679265)]
        ),
        entry(
          "UC9UI_fNxTbfEJImAg5Y7pOw",
          "レインボーコントチャンネル",
          ["g:y6447"],
          "",
          "コント動画をもとにした漫画「メゾン・ド・レインボー」が生まれた。「ラジオがやりたい、でもオファーがない、なら自分たちで」と始めた金曜の生配信「虹色の金曜日」も、2022年に1周年の公開収録を行っている。",
          [natalie(510061), natalie(469518)]
        ),
        entry(
          "UC6VjNLslXbb6Stl0I2MkQWA",
          "ガーリィレコードチャンネル",
          ["g:y6626"],
          "2022年10月に100万人",
          "コンビのガーリィレコードに太郎らが加わったユニットで運営。100万人の突破を記念して、なんばグランド花月から始まる4都市ツアーを開いた。よしもとの「芸人YouTubeの先駆け」と紹介されている。",
          [natalie(502815), natalie(575407), natalie(662529)]
        ),
        entry(
          "UConIcs8o0z5vYTamGtq-Lsw",
          "東京03 Official YouTube Channel",
          ["g:tokyo03"],
          "",
          "単独公演のコントを期間限定で一挙公開するのが、夏休みと年末の恒例。2024年末の137本から回を追うごとに増え、2026年12月30日には25公演の160本を公開した。",
          [natalie(705308), natalie(605948)]
        ),
        entry(
          "UCT5BVYrrhS7gD5xzloZ8FhA",
          "バンカラジオ",
          ["g:ohtapro-bankaradio"],
          "2017年にコンビ結成",
          "早稲田大学出身のきいたとやねすけの2人組。「天才小学生」と「最恐の母」のやりとりを描くコメディー動画で小学生の人気を集めた。世界中の人に見てもらえる動画を作ることを目標に掲げている。",
          [
            ["HugKum", "https://hugkum.sho.jp/576288"],
            [
              "テレ東プラス",
              "https://www.tv-tokyo.co.jp/plus/entertainment/entry/202402/14655.html",
            ],
          ]
        ),
      ]),
    },
    {
      id: "talk",
      title: "企画・トークで人気のチャンネル",
      lead: "登録者の多い順です。",
      entries: bySubscribers([
        entry(
          "UCIR2mQ77wHrLMreV45nYhgw",
          "かまいたちチャンネル",
          ["g:y636"],
          "2020年2月20日開設",
          "「ダウンタウンDX」で松本人志に名前を相談し、ボケとして返ってきた「ねおミルクボーイ」のまま始めた。最初の動画は、ミルクボーイとインフルエンサーのねおに、名前を使う許可をもらいに行く内容だった。",
          [natalie(368114)]
        ),
        entry(
          "UCpGpA7mSYmNJjLiJxKso5QA",
          "しもふりチューブ",
          ["g:shimofuri"],
          "2019年7月10日開設",
          "M-1グランプリで優勝した翌年に「漫才100本アップ」を目標にして始めた。2023年10月、芸人コンビのチャンネルとしてはかまいたち、チョコレートプラネットに続く3組目の200万人に到達した。",
          [natalie(339102), ["KAI-YOU", "https://kai-you.net/article/87240"]]
        ),
        entry(
          "UC1H5dv45x2aFKk-6JZLSWIQ",
          "粗品 Official Channel",
          ["p:soshina"],
          "2022年5月に100万人",
          "霜降り明星・粗品の個人チャンネル。100万人の達成直前には、日本ダービーでその時点の登録者数と同じ99万9900円を1頭の単勝に賭け、外したことを動画で明かした。",
          [["KAI-YOU", "https://kai-you.net/article/83783"]]
        ),
        entry(
          "UC8embhEdS-QrY3K6XcoyyNg",
          "バキ童チャンネル",
          ["g:titan-haruhiko"],
          "2020年11月開設",
          "春とヒコーキ・ぐんぴぃが2019年に受けた街頭インタビューの一言がネットで広まり、それを看板にして始めた。ネット文化を掘り下げる企画などで伸び、2025年末に200万人を突破。翌年の単独ライブは初めて全国4都市を回った。",
          [
            [
              "デイリースポーツ",
              "https://www.daily.co.jp/gossip/2023/03/18/0016152694.shtml",
            ],
            ["KAI-YOU", "https://kai-you.net/article/87868"],
            natalie(655812),
          ]
        ),
        entry(
          "UCNvcNd31bA-XERO6LGy4blw",
          "さらば青春の光 Official YouTube Channel",
          ["g:saraba"],
          "2018年10月1日開設",
          "カジサックと同じ日に、長尺のコントを届けるチャンネルとして始まった。森田哲矢は「事務所の家賃くらい稼げればいいな」という気持ちだったと振り返り、空いた時間に事務所へ集まってそのままカメラを回すことが多いと話している。",
          [
            natalie(301818),
            ["週刊女性PRIME", "https://www.jprime.jp/articles/-/31328"],
          ]
        ),
        entry(
          "UCsSVOnuH739ibN24Lma-12Q",
          "タイムマシーン3号 Official YouTube Channel",
          ["g:timemachine3"],
          "2019年9月開設",
          "2024年10月9日に100万人を突破した。まだ99万人台だった夕方に、2日後の100万人記念の生配信を告知すると、数時間後に達成した。",
          [natalie(594636)]
        ),
        entry(
          "UC2NujFa5X09CdV0YCntmQDg",
          "板橋ハウス",
          ["g:y8773", "g:y8835", "g:y8902"],
          "",
          "めぞん・吉野おいなり君、軟水つるまる、ピュート竹内という、別々のコンビの3人によるチャンネル。CS放送のTBSチャンネル1で冠特番が2023年から始まり、2026年3月に第4弾が放送された。",
          [natalie(659623)]
        ),
      ]),
    },
    {
      id: "hobby",
      title: "趣味・特技を生かしたチャンネル",
      lead: "登録者の多い順です。",
      entries: bySubscribers([
        entry(
          "UCDn8Lqf-x0zD8hmFUg08f6w",
          "【ゲーム実況】EIKO!GO!!",
          ["p:maseki-19"],
          "2020年1月開設",
          "狩野英孝が「バイオハザード」シリーズなどを実況。うまくないからこそ起こるハプニングと、それを笑いに変える一言で人気を集めた。2024年4月に200万人、2026年8月31日に300万人を突破し、新宿と仙台の大型ビジョンで記念映像を流すと発表した。",
          [["KAI-YOU", "https://kai-you.net/article/96417"], natalie(380914)]
        ),
        entry(
          "UCSACDJBZm4UiVK3CnZ5G7aw",
          "【料理】馬場ごはん",
          ["p:y53"],
          "2020年4月開設",
          "ロバート・馬場裕之が、家で作れる簡単なレシピを紹介する。5月1日に始める予定だったが、外出自粛の続く中で役に立ちたいと配信を早めた。2025年には厳選したレシピ集も発売された。",
          [natalie(375826), natalie(607479)]
        ),
        entry(
          "UCXw-7zNPhqafIR0o-vqXX3w",
          "【旧車・DIY】SATAbuilder's",
          ["p:y218"],
          "2020年2月開設",
          "バッドボーイズ・佐田正樹が、旧車のバイクや車のカスタム、レストアを見せる。DIY、観葉植物、ソフビなど好きなものを掘り下げ、趣味をまとめた書籍も出した。",
          [["GetNavi web", "https://getnavi.jp/entertainment/741404/"]]
        ),
        entry(
          "UCmWVwb1NqEe1PuVf199ii-w",
          "【iPhone・家電】かじがや電器店",
          ["p:y6537"],
          "",
          "家電芸人のかじがや卓哉が、iPhoneの便利な使い方などを紹介する。今田耕司が周囲に薦めてくれたことをきっかけに、当時の社長から「iPhone詳しいらしいからYouTubeやれ」と言われて始めたという。",
          [["文春オンライン", "https://bunshun.jp/articles/-/53800?page=5"]]
        ),
      ]),
    },
    {
      id: "world",
      title: "海外のファンが多いチャンネル",
      entries: [
        entry(
          "UCdrW_2x4vszkAlR6-qj9j0w",
          "Wes-P / ウエスP",
          ["p:y6639"],
          "",
          "体に載せた布でテーブルクロス引きをする動画が海外で広まり、各国の「ゴット・タレント」に出演。2022年4月にはTikTokのフォロワーが日本の芸人で初めて1000万人を超えた。2026年11月からは芸歴20周年を記念し、世界の著名人20人と共演する動画を順次公開している。",
          [
            ["文春オンライン", "https://bunshun.jp/articles/-/55197"],
            ["文春オンライン（前編）", "https://bunshun.jp/articles/-/55196"],
            natalie(608710),
            natalie(697882),
          ]
        ),
        entry(
          "UCA7W1UaXoVTQJHnevHYdqHQ",
          "シャルロットのダンシングTV",
          ["p:y7569"],
          "",
          "インド、インドネシア、フィリピンで人気が高い。訪日客向けの公演も行う「よしもと道頓堀シアター」の2025年2月の発表会見に出席し、登録者280万人と紹介されて吉村崇を驚かせた。",
          [["ウォーカープラス", "https://www.walkerplus.com/article/1248571/"]]
        ),
      ],
    },
    {
      id: "2026",
      title: "2026年に話題になったチャンネル",
      lead: "新しい順です。",
      entries: [
        entry(
          "UCqK8DxYjYxJGoMmBdsSn_jw",
          "えぐいっちtokyo（仮）",
          ["p:y7030"],
          "2026年10月に10万人突破を発表",
          "9番街レトロ・なかむらしゅんのチャンネル。開設から4年で10万人に達し、2027年3月26日に東京・立川ステージガーデンで記念ライブを開く。2024年には書籍にもなった。",
          [natalie(696164)]
        ),
        {
          name: "NEWSクライシス",
          who: ["p:kawaharakatsumi"],
          meta: "2026年8月に10万人突破を発表",
          body: "天竺川原が司会、真空ジェシカ・川北茂澄がコメンテーターを務めるテレビ大阪のニュース番組。番組のYouTubeチャンネルが開設から約7か月半で10万人に達し、同局で史上最速となった。",
          sources: [natalie(683841)],
        },
        entry(
          NEWYORK,
          "ニューヨーク Official Channel",
          ["g:y3153"],
          "2026年3月に改革案の動画を公開",
          `テレビ番組で令和ロマン・くるまとダウ90000・蓮見翔に「バズるための動きができていない」と指摘され、100万人に届く方法を蓮見と話し合う動画を公開した。当時42万人だった登録者は、${asOf}時点で${subscribers(NEWYORK)}万人。`,
          [natalie(663576)]
        ),
      ],
    },
  ],
  notes: [
    `登録者数は${asOf}に取得した、YouTubeに表示される概数です。本文中の過去の人数は、出典の記事が書かれた時点のものです。`,
    "開設の経緯や企画、節目の記録を報道で確認できたチャンネルから選んで載せています。すべての芸人のチャンネルの一覧ではありません。",
    "登録者数の順位は「芸人のYouTube登録者数ランキング」に載せています。",
  ],
  related: [
    ["/ranking/youtube/", "芸人のYouTube登録者数ランキング"],
    ["/tokushu/business/", "芸人の飲食店・ブランド・会社"],
    ["/tokushu/songs/", "芸人が出した曲"],
    ["/ranking/", "ランキング一覧"],
  ],
}
