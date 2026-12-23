import type { Feature } from "@/app/tokushu/feature"

export const feature: Feature = {
  href: "/tokushu/idol-units/",
  title:
    "芸人のアイドルユニットまとめ｜漫烈・GEININ TUNE・吉本坂46のメンバーと活動",
  label: "芸人のアイドルユニット",
  description:
    "お笑い芸人がメンバーのアイドルユニット・音楽ユニットを特集。漫烈、GEININ TUNE、吉本坂46、KOUGU維新、美炎-BIEN-、RADIO FISH、吉本印天然素材などのメンバー、結成のきっかけ、代表曲をまとめました。",
  published: "2026-12-23",
  lead: "歌って踊り、ときには写真集も出す。お笑い芸人が本気で、あるいは企画として取り組んだアイドルユニットを、メンバーと活動の記録とともに紹介します。",
  points: [
    "2026年は漫烈が「A-11」を配信リリースし、GEININ TUNEが番組の企画から誕生した",
    "最大規模は、秋元康プロデュースの吉本坂46。2018年に46人で結成し、2022年2月に活動を休止した",
    "1991年結成の吉本印天然素材は、ナインティナインやFUJIWARAが参加した先駆けのユニット",
  ],
  sections: [
    {
      id: "idols",
      title: "アイドルとして活動するユニット",
      entries: [
        {
          name: "漫烈",
          who: [
            "p:y5940",
            "p:y5080",
            "p:y5190",
            "p:y2848",
            "p:y5782",
            "p:y6358",
          ],
          meta: "2025年8月始動 / 代表曲「A-11」「LOVE T O」",
          body: "よしもと漫才劇場から生まれた「おじさん芸人アイドル」。黒帯のてらうちがプロデューサー兼リーダーで、5人で始まり、2025年11月にカベポスターの浜田順平が加わって6人になった。2026年5月6日に「A-11」を配信リリースし、同月にNMB48と合同ライブを開催。10月には初の写真集も発売した。",
          sources: [
            [
              "Wikipedia「漫烈」",
              "https://ja.wikipedia.org/wiki/%E6%BC%AB%E7%83%88",
            ],
            ["ORICON NEWS", "https://www.oricon.co.jp/news/2446924/full/"],
            ["FANY Magazine", "https://magazine.fany.lol/294034/"],
          ],
        },
        {
          name: "GEININ TUNE",
          who: [
            "p:y637",
            "たける（東京ホテイソン）",
            "ガク（真空ジェシカ）",
            "p:omiokurishinichi",
            "p:sma-n042-2",
          ],
          meta: "2026年4月誕生 / デビュー曲「ワイワイわっしょい」",
          body: "テレビ朝日系「かまいガチ」の企画から生まれた5人組。かまいたちの山内健司が「アイドルデビューしたい」と呼びかけ、2026年4月29日の放送でデビュー曲を披露した。それぞれに担当カラーがある。",
          sources: [
            ["お笑いナタリー", "https://natalie.mu/owarai/news/670256"],
            ["モデルプレス", "https://mdpr.jp/news/detail/4773623"],
          ],
        },
        {
          name: "吉本坂46",
          who: [
            "p:y141",
            "p:y5100",
            "p:y2758",
            "p:y6042",
            "p:y711",
            "p:y112",
            "p:y6426",
            "p:y6425",
            "ほか",
          ],
          meta: "2018年結成、2022年2月活動休止 / 代表曲「泣かせてくれよ」",
          body: "秋元康がプロデュースする「坂道シリーズ」の第3弾。吉本興業グループに所属するタレントのオーディションで46人を選び、2018年12月にCDデビューした。シングルを3枚、アルバムを1枚発表。新型コロナウイルスの感染拡大を理由に、2022年2月5日のライブ「冬眠」で活動を休止した。芸人以外のタレントも在籍した。",
          sources: [
            [
              "Wikipedia「吉本坂46」",
              "https://ja.wikipedia.org/wiki/%E5%90%89%E6%9C%AC%E5%9D%8246",
            ],
          ],
        },
      ],
    },
    {
      id: "tv",
      title: "番組から生まれた音楽ユニット",
      entries: [
        {
          name: "KOUGU維新",
          who: [
            "g:horipro-com-kitsune",
            "g:y4656",
            "p:watanabe-4000081-3",
            "ほか",
          ],
          meta: "2020年7月テレビ初登場",
          body: "きつねが中心となり、工具を擬人化したキャラクターで歌い踊る「2.7次元」のアイドル。日本テレビ系「有吉の壁」のブレイク芸人選手権で話題になり、空気階段や四千頭身の石橋遼大らが加わってシリーズになった。",
          sources: [
            [
              "Wikipedia「有吉の壁」",
              "https://ja.wikipedia.org/wiki/%E6%9C%89%E5%90%89%E3%81%AE%E5%A3%81",
            ],
            ["お笑いナタリー", "https://natalie.mu/owarai/news/691571"],
          ],
        },
        {
          name: "美炎-BIEN-",
          who: ["p:y2668", "p:y2669", "p:y2757", "p:y2756"],
          meta: "2022年9月 アルバム「White Tissue」発売",
          body: "チョコレートプラネットの2人と、パンサーの向井慧・菅良太郎による「鼻詰まり系ヴィジュアルバンド」。「有吉の壁」から生まれ、1stアルバムには河村隆一やNIGHTMAREとの曲も収めた。",
          sources: [
            [
              "吉本興業 プレスリリース",
              "https://prtimes.jp/main/html/rd/p/000001633.000029501.html",
            ],
            [
              "TOWER RECORDS ONLINE",
              "https://tower.jp/article/feature_item/2022/07/26/0703",
            ],
          ],
        },
        {
          name: "矢島美容室",
          who: ["とんねるず", "DJ OZMA"],
          meta: "2008年10月CDデビュー / 代表曲「ニホンノミカタ -ネバダカラキマシタ-」",
          body: "フジテレビ系「とんねるずのみなさんのおかげでした」から生まれた、ネバダ州出身の母娘という設定の3人組。デビュー曲はオリコンチャートで初登場3位を記録し、2010年には映画も公開された。",
          sources: [
            [
              "BCN+R",
              "https://www.bcnretail.com/market/detail/20211212_257372.html",
            ],
            ["シネマトゥデイ", "https://www.cinematoday.jp/news/N0021504"],
          ],
        },
      ],
    },
    {
      id: "music",
      title: "ダンス・音楽で活動したユニット",
      entries: [
        {
          name: "RADIO FISH",
          who: [
            "p:nakataatsuhiko",
            "p:fujimorishingo",
            "FISHBOY",
            "ほかダンサー3人",
          ],
          meta: "2014年結成 / 代表曲「PERFECT HUMAN」",
          body: "オリエンタルラジオの2人と、中田敦彦の弟でダンサーのFISHBOYらによる6人組のダンス&ボーカルユニット。2015年12月に配信した「PERFECT HUMAN」がヒットし、2016年のNHK紅白歌合戦に出場した。",
          sources: [
            [
              "Wikipedia「RADIO FISH」",
              "https://ja.wikipedia.org/wiki/RADIO_FISH",
            ],
            ["モデルプレス", "https://mdpr.jp/music/1650384"],
          ],
        },
        {
          name: "スマイルフレンズ",
          who: ["g:kanamestone", "p:y7258", "p:yoshimoto-m1-42523-2"],
          meta: "2026年5月 アイドルとのツーマンライブを開催",
          body: "カナメストーン、野澤輸出、橋本ン。の4人による、NSC時代の同期のユニット。コントに加えてバンド形式の音楽活動もしている。アイドルグループSOMOSOMOの主催企画で共演した。",
          sources: [
            ["お笑いナタリー", "https://natalie.mu/owarai/news/669294"],
            [
              "PR TIMES",
              "https://prtimes.jp/main/html/rd/p/000000294.000036931.html",
            ],
          ],
        },
        {
          name: "吉本印天然素材",
          who: [
            "g:y267",
            "雨上がり決死隊",
            "p:y27",
            "p:y26",
            "g:y107",
            "p:hoshida",
            "p:y6224",
            "g:y282",
          ],
          meta: "1991年9月結成、1999年解散",
          body: "吉本興業の若手芸人によるユニットで、同名のテレビ番組が1991年10月に日本テレビ系で始まった。ナインティナインは1994年、雨上がり決死隊は1996年まで参加。その後「天然劇場」と改名し、1999年に解散した。",
          sources: [
            [
              "Wikipedia「吉本印天然素材」",
              "https://ja.wikipedia.org/wiki/%E5%90%89%E6%9C%AC%E5%8D%B0%E5%A4%A9%E7%84%B6%E7%B4%A0%E6%9D%90",
            ],
          ],
        },
      ],
    },
  ],
  notes: [
    "芸人がメンバーの中心で、アイドルを名乗るか、歌やダンスで活動したユニットを選びました。すべてのユニットの一覧ではありません。",
    "メンバーは主な人だけを載せている場合があります。名前は現在登録している芸名です。",
    "活動状況は2026年12月23日時点で確認できた内容です。",
  ],
  related: [
    ["/tokushu/race-units/", "賞レースのために結成されたユニット"],
    ["/tokushu/business/", "芸人の飲食店・ブランド"],
    ["/programs/", "番組一覧"],
  ],
}
