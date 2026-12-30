import type { Entry, Feature } from "@/app/tokushu/feature"
import { HREF, shopHref, shops } from "./shops"

const entriesOf = (closed: boolean): Entry[] =>
  shops
    .filter((s) => !!s.closed === closed)
    .map((s) => ({
      name: s.name,
      href: shopHref(s),
      more: "店の詳細と年表を見る",
      who: s.who,
      meta: s.meta,
      body: s.summary,
      sources: s.sources,
    }))

export const feature: Feature = {
  href: HREF,
  title:
    "芸人の飲食店・ブランド・会社まとめ｜店を営む芸人とプロデュースブランド【2026年】",
  label: "芸人の飲食店・ブランド",
  description:
    "お笑い芸人が営む飲食店、プロデュースするアパレル・食品ブランド、立ち上げた会社を紹介。ヒコロヒーのワインバー、槙尾ユウスケのマキオカリー、たむらけんじの炭火焼肉たむら、餅田コシヒカリのモチュレなどを、本人の関わり方とともにまとめました。",
  published: "2026-12-23",
  lead: "カレー店の店主、焼肉店のオーナー、アパレルのデザイナー、清掃会社の社長。舞台の外でも事業を手がける芸人と、その店やブランドをまとめました。飲食店には、基本情報や開業の経緯をまとめた個別ページがあります。",
  points: [
    "2026年はヒコロヒーが歌舞伎町でワインバーを始め、餅田コシヒカリとバービーがアパレルブランドを立ち上げた",
    "オモロー山下（現・インタビューマン山下）が始めた山下本気うどんは、上場企業の運営で国内24店舗に広がった",
    "宮迫博之がプロデュースした焼肉店「牛宮城」は、2026年11月28日での閉店を発表した",
  ],
  sections: [
    {
      id: "food",
      title: "飲食店",
      entries: entriesOf(false),
    },
    {
      id: "brands",
      title: "アパレル・食品のブランド",
      entries: [
        {
          name: "Moturé（モチュレ）",
          who: ["p:mochidakoshihikari"],
          meta: "アパレル / 2026年5月始動",
          body: "「もっと自分らしく」がコンセプトのブランド。Mから5Lまでのサイズをそろえる。",
          sources: [
            [
              "FASHIONSNAP",
              "https://www.fashionsnap.com/article/2026-05-08/moture/",
            ],
          ],
        },
        {
          name: "BABIULOUS（バビュラス）",
          who: ["p:watanabe-4000009-2"],
          meta: "アパレル / 2026年6月発表",
          body: "フォーリンラブのバービーが立ち上げ、テレビ通販のQVCで初披露すると発表した。バービーは下着ブランドのPEACH JOHNとも、コラボブランド「LuhuL dada」を展開している。",
          sources: [
            [
              "DailyNewsOnline（dメニューニュース）",
              "https://topics.smt.docomo.ne.jp/article/dailynewsonline/entertainment/dailynewsonline-3067971",
            ],
            [
              "マイナビウーマン",
              "https://woman.mynavi.jp/article/260209_1170841-5/",
            ],
          ],
        },
        {
          name: "HIROKI TSUZUKI",
          who: ["p:watanabe-4000081-1"],
          meta: "アパレル / 2023年始動",
          body: "四千頭身のメンバーだった都築拓紀が、自分の名前を付けて始めたブランド。自らデザイナーを務める。",
          sources: [
            ["Qetic", "https://qetic.jp/interview/tsuzuki-2511/470033/"],
          ],
        },
        {
          name: "PUNYUS（プニュズ）",
          who: ["p:y2710"],
          meta: "アパレル / 運営はウィゴー",
          body: "渡辺直美がプロデュースするブランド。フリーサイズから6Lまでの幅広いサイズを展開し、渋谷109に1号店を出した。",
          sources: [
            ["シブヤ経済新聞", "https://www.shibukei.com/headline/14851/"],
            [
              "Wikipedia「渡辺直美」",
              "https://ja.wikipedia.org/wiki/%E6%B8%A1%E8%BE%BA%E7%9B%B4%E7%BE%8E",
            ],
          ],
        },
        {
          name: "EXIEEE（イグジー）",
          who: ["g:y6547"],
          meta: "アパレル / 2020年春夏に始動",
          body: "EXITの2人がプロデューサーを務め、ウィゴーと組んで「ネオ渋谷系」を掲げたブランド。",
          sources: [["WWDJAPAN", "https://www.wwdjapan.com/articles/1035752"]],
        },
        {
          name: "てつじの酒",
          who: ["p:y112"],
          meta: "日本酒",
          body: "シャンプーハットのてつじが、田植えから仕込みまで手がける日本酒づくりのプロジェクト。地元の東大阪の田んぼで酒米を育て、クラウドファンディングで参加者を募った。",
          sources: [
            [
              "東大阪経済新聞",
              "https://higashiosaka.keizai.biz/headline/1461/",
            ],
            ["FANY Action", "https://action.fany.lol/projects/706"],
          ],
        },
        {
          name: "準米",
          who: ["p:y141"],
          meta: "米 / 2019年に農業を開始",
          body: "次長課長の河本準一がプロデュースする米。大分の米のおいしさに感動して農業を始め、出身地の岡山県津山市でも農家と組んで栽培している。",
          sources: [
            [
              "田舎暮らしの本 Web",
              "https://inakagurashiweb.com/archives/53236/",
            ],
            ["Smart FLASH", "https://smart-flash.jp/entame/228601/1/1/"],
          ],
        },
      ],
    },
    {
      id: "companies",
      title: "会社を立ち上げた芸人",
      entries: [
        {
          name: "株式会社ピカピカ",
          who: ["p:irieshinya"],
          meta: "清掃業 / 2020年設立",
          body: "元カラテカの入江慎也が代表を務める清掃会社。清掃のアルバイトを経て起業し、ハウスクリーニングやオフィスの清掃を手がける。大阪に進出し、フランチャイズでも支店を広げた。",
          sources: [
            ["中日スポーツ", "https://www.chunichi.co.jp/article/98262"],
            ["ORICON NEWS", "https://www.oricon.co.jp/news/2186570/full/"],
          ],
        },
        {
          name: "株式会社CHIMNEY TOWN",
          who: ["p:nishinoakihiro"],
          meta: "エンターテインメント / 2020年設立",
          body: "キングコングの西野亮廣が「株式会社NISHINO」として設立し、2021年2月に今の社名に改めた。",
          sources: [
            [
              "Wikipedia「西野亮廣」",
              "https://ja.wikipedia.org/wiki/%E8%A5%BF%E9%87%8E%E4%BA%AE%E5%BB%A3",
            ],
          ],
        },
      ],
    },
    {
      id: "closed",
      title: "閉店した店",
      entries: entriesOf(true),
    },
  ],
  notes: [
    "本人が経営、創業、プロデュースのいずれかで関わったと、報道や公式サイトで確認できた店・ブランド・会社を選びました。すべての一覧ではありません。",
    "経営とプロデュースは関わり方が違うため、分かる範囲で本文に書き分けています。",
    "2026年12月23日までに確認した内容です。営業状況は変わることがあるため、訪れる前に公式の情報を確かめてください。",
  ],
  related: [
    ["/tokushu/units/", "芸人のユニット・アイドル"],
    ["/tokushu/race-units/", "賞レースのために結成されたユニット"],
    ["/agencies/", "事務所一覧"],
  ],
}
