import type { Feature } from "@/app/tokushu/feature"

export const feature: Feature = {
  href: "/tokushu/business/",
  title:
    "芸人の飲食店・ブランド・会社まとめ｜店を営む芸人とプロデュースブランド【2026年】",
  label: "芸人の飲食店・ブランド",
  description:
    "お笑い芸人が営む飲食店、プロデュースするアパレル・食品ブランド、立ち上げた会社を紹介。ヒコロヒーのワインバー、槙尾ユウスケのマキオカリー、たむらけんじの炭火焼肉たむら、餅田コシヒカリのモチュレなどを、本人の関わり方とともにまとめました。",
  published: "2026-12-23",
  lead: "カレー店の店主、焼肉店のオーナー、アパレルのデザイナー、清掃会社の社長。舞台の外でも事業を手がける芸人と、その店やブランドをまとめました。",
  points: [
    "2026年はヒコロヒーが歌舞伎町でワインバーを始め、餅田コシヒカリとバービーがアパレルブランドを立ち上げた",
    "オモロー山下（現・インタビューマン山下）が始めた山下本気うどんは、上場企業の運営で国内24店舗に広がった",
    "宮迫博之がプロデュースした焼肉店「牛宮城」は、2026年11月28日での閉店を発表した",
  ],
  sections: [
    {
      id: "food",
      title: "飲食店",
      entries: [
        {
          name: "ツレの墓bar",
          who: ["p:shochiku-hikorohi"],
          meta: "ビストロワインバー / 東京・歌舞伎町 / 2026年1月開業",
          body: "ヒコロヒーがオーナーを務める完全予約制の店。通っていた店の店主が亡くなったことを受けて、店を買い取った。2026年12月には、開店でできた借金が減ってきたと話している。",
          sources: [
            [
              "デイリースポーツ",
              "https://www.daily.co.jp/gossip/2026/12/08/0021116864.shtml",
            ],
            [
              "スポーツ報知（Yahoo!ニュース）",
              "https://news.yahoo.co.jp/articles/641cba201aaafbe2be20ed366eef5af1f0f307a7",
            ],
          ],
        },
        {
          name: "カリガリ マキオカリー",
          who: ["p:sunmusic-kamomental-2"],
          meta: "スパイスカレー / 東京・三軒茶屋、新宿三丁目 / 2020年開業",
          body: "かもめんたるの槙尾ユウスケが店主のカレー店。バーが営業しない昼の時間を借りる「間借り」で始めた。2026年11月24日には、新宿三丁目に「35号店」を開いた。",
          sources: [
            ["favy", "https://www.favy.jp/topics/29688"],
            [
              "新宿三丁目ドットコム",
              "https://shinjuku-sanchome.com/makiocurry35.html/",
            ],
          ],
        },
        {
          name: "馬肉屋たけし",
          who: ["p:maseki-6"],
          meta: "馬肉料理 / 東京・恵比寿 / 2007年開業",
          body: "ドロンズ石本がオーナーの馬肉専門店。自ら仕込みや調理をして接客にも立つ。2026年11月の取材では、年末で20年目に入ると話している。",
          sources: [
            [
              "日刊ゲンダイDIGITAL",
              "https://www.nikkan-gendai.com/articles/view/geino/395156",
            ],
            ["馬肉屋たけし 公式サイト", "https://ba29takeshi.tokyo/"],
          ],
        },
        {
          name: "炭火焼肉たむら",
          who: ["p:y660"],
          meta: "焼肉 / 大阪・兵庫・和歌山 / 2006年11月開業",
          body: "たむらけんじが大阪市城東区で始めた焼肉店。経営の悪化で店舗を減らし、2024年11月の時点では4店舗。たむらは同じ時期に移住先のアメリカから帰国し、立て直しに取り組んだ。",
          sources: [
            [
              "Wikipedia「炭火焼肉たむら」",
              "https://ja.wikipedia.org/wiki/%E7%82%AD%E7%81%AB%E7%84%BC%E8%82%89%E3%81%9F%E3%82%80%E3%82%89",
            ],
          ],
        },
        {
          name: "山下本気うどん",
          who: ["p:intabyumanyamashita"],
          meta: "うどん / 関東中心に国内24店舗、タイ1店舗 / 2012年創業",
          body: "元ジャリズムのオモロー山下（現・インタビューマン山下）が目黒で始めた。2017年に株式会社ガーデンとライセンス契約を結び、その後に商標も同社へ移った。現在は同社が運営する。",
          sources: [
            [
              "ガーデン プレスリリース（2026年11月30日）",
              "https://prtimes.jp/main/html/rd/p/000000393.000027681.html",
            ],
          ],
        },
        {
          name: "違う家",
          who: ["p:y2539"],
          meta: "家系ラーメン / 東京・早稲田",
          body: "ものいいの吉田サラダが営むラーメン店。店内には有名人のサイン色紙が並ぶ。",
          sources: [
            [
              "Smart FLASH（ライブドアニュース、2026年1月）",
              "https://news.livedoor.com/article/detail/30351143/",
            ],
          ],
        },
        {
          name: "でびっとラーメン・伊藤商店",
          who: ["デビット伊東"],
          meta: "ラーメン / 東京・神奈川",
          body: "元B21スペシャルのデビット伊東のラーメン店。テレビ番組の企画での修業から始まった。公式サイトには中延、桜新町、大和鶴間と、真鶴の伊藤商店の4店舗が載っている。",
          sources: [
            ["でびっとラーメン 公式サイト", "https://www.davidramen.com/"],
          ],
        },
        {
          name: "はまやねんのキッチンカー",
          who: ["p:y5756"],
          meta: "移動販売 / 2022年にキッチンカーを購入",
          body: "8.6秒バズーカーのはまやねんが、キッチンカーで各地のイベントに出店している。2026年5月には神戸の「こうべアグリパーク」に参加した。",
          sources: [
            [
              "Wikipedia「8.6秒バズーカー」",
              "https://ja.wikipedia.org/wiki/8.6%E7%A7%92%E3%83%90%E3%82%BA%E3%83%BC%E3%82%AB%E3%83%BC",
            ],
          ],
        },
      ],
    },
    {
      id: "brands",
      title: "アパレル・食品のブランド",
      entries: [
        {
          name: "Moturé（モチュレ）",
          who: ["餅田コシヒカリ"],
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
          who: ["入江慎也"],
          meta: "清掃業 / 2020年設立",
          body: "元カラテカの入江慎也が代表を務める清掃会社。清掃のアルバイトを経て起業し、ハウスクリーニングやオフィスの清掃を手がける。大阪に進出し、フランチャイズでも支店を広げた。",
          sources: [
            ["中日スポーツ", "https://www.chunichi.co.jp/article/98262"],
            ["ORICON NEWS", "https://www.oricon.co.jp/news/2186570/full/"],
          ],
        },
        {
          name: "株式会社CHIMNEY TOWN",
          who: ["西野亮廣"],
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
      entries: [
        {
          name: "牛宮城",
          who: ["宮迫博之"],
          meta: "焼肉 / 東京・渋谷 / 2022年3月開業、2026年11月28日閉店と発表",
          body: "元雨上がり決死隊の宮迫博之がプロデュースした焼肉店。2024年8月に店の株を売却したと説明していた。閉店の理由には、設備の不具合が見つかったことを挙げている。",
          sources: [
            [
              "ENCOUNT（Yahoo!ニュース）",
              "https://news.yahoo.co.jp/articles/cd825798a925079d33b1c290e7799e557b8c9036",
            ],
          ],
        },
        {
          name: "せじけん",
          who: ["p:y21"],
          meta: "居酒屋・ローストビーフ丼など / 東京・幡ヶ谷、吉祥寺ほか",
          body: "千原せいじが展開した店。芸人が店員として働く幡ヶ谷の居酒屋で知られた。吉祥寺の「せじけんビーフ酒場」は2018年に閉店し、幡ヶ谷の店も閉店している。",
          sources: [
            [
              "ナリナリドットコム",
              "https://www.narinari.com/Nd/20180649974.html",
            ],
            ["食べログ", "https://tabelog.com/tokyo/A1318/A131807/13114210/"],
          ],
        },
      ],
    },
  ],
  notes: [
    "本人が経営、創業、プロデュースのいずれかで関わったと、報道や公式サイトで確認できた店・ブランド・会社を選びました。すべての一覧ではありません。",
    "経営とプロデュースは関わり方が違うため、分かる範囲で本文に書き分けています。",
    "2026年12月23日までに確認した内容です。営業状況は変わることがあるため、訪れる前に公式の情報を確かめてください。",
  ],
  related: [
    ["/tokushu/idol-units/", "芸人のアイドルユニット"],
    ["/tokushu/race-units/", "賞レースのために結成されたユニット"],
    ["/agencies/", "事務所一覧"],
  ],
}
