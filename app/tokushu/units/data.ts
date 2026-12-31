import type { Entry, Feature } from "@/app/tokushu/feature"
import { HREF, KINDS, unitHref, units } from "./list"

const SHOWN = 8

const entriesOf = (kind: (typeof KINDS)[number]): Entry[] =>
  units
    .filter((u) => u.kind === kind)
    .map((u) => ({
      name: u.name,
      href: unitHref(u),
      who: [
        ...u.members.slice(0, SHOWN).map(([m]) => m),
        ...(u.members.length > SHOWN ? ["ほか"] : []),
      ],
      meta: u.meta,
      body: u.summary,
      sources: u.sources,
    }))

export const feature: Feature = {
  href: HREF,
  title:
    "芸人のユニットまとめ｜吉本印天然素材・漫烈・吉本坂46など売り出しからアイドルまで",
  label: "芸人のユニット・アイドル",
  description:
    "お笑い芸人のユニットを特集。若手を売り出した吉本印天然素材やフルーツ大統領、アイドルの漫烈や吉本坂46、お抹茶煎じ隊、番組から生まれたNO PLANやKOUGU維新、同期で全国を回る漫才大家族まで、メンバーと活動の記録をまとめました。",
  published: "2026-12-23",
  lead: "若手をまとめて売り出すため、アイドルとして歌い踊るため、番組の企画で。コンビの枠を超えて組まれた芸人のユニットを、成り立ちごとに紹介します。活動の記録が多いユニットには、年表や作品をまとめた個別ページがあります。",
  points: [
    "若手をユニットにして売り出す形は、1972年のザ・パンダ、1991年の吉本印天然素材、1995年のフルーツ大統領と受け継がれた",
    "最大規模のアイドルは、秋元康プロデュースの吉本坂46。2018年に46人で結成し、2022年2月に活動を休止した",
    "漫烈、ZiDol、メトロンズ、漫才大家族は2026年も公演や作品の発表を続けている",
  ],
  sections: [
    {
      id: "agency",
      title: "若手を売り出したユニット",
      entries: [
        {
          name: "ザ・パンダ",
          who: ["p:y701", "p:y695", "p:y712", "p:hayashiyakosome4"],
          meta: "1972年結成",
          body: "毎日放送「ヤングおー!おー!」から生まれた、若手落語家4人のユニット。当時のディレクターは「お笑い版フォーリーブス」の発想だったと振り返っている。1975年にシングルを発売。のちに明石家さんまが加わり「SOS」になった。",
          sources: [
            [
              "Wikipedia「ヤングおー!おー!」",
              "https://ja.wikipedia.org/wiki/%E3%83%A4%E3%83%B3%E3%82%B0%E3%81%8A%E3%83%BC!%E3%81%8A%E3%83%BC!",
            ],
            ["中井秀範のnote", "https://note.com/nakai1958jp/n/n8484a52a9b73"],
          ],
        },
        ...entriesOf("agency"),
      ],
    },
    {
      id: "idols",
      title: "アイドルとして活動したユニット",
      entries: [
        ...entriesOf("idols"),
        {
          name: "GEININ TUNE",
          who: [
            "p:y637",
            "p:grape-tokyo-hoteison-1",
            "p:gaku",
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
      ],
    },
    {
      id: "tv",
      title: "番組やCMから生まれたユニット",
      entries: [
        ...entriesOf("tv"),
        {
          name: "GB",
          who: ["g:y235", "g:burazasu", "グレートホーン", "g:ohayou"],
          meta: "2004年3月CDデビュー",
          body: "テレビ東京系「アイアイタイフーン」の企画から生まれた、若手コンビ4組8人のバンド。各コンビの1人が楽器を担当し、相方はコーラスと営業に回った。「足跡／負けるもんか」でデビューし、オリコンのデイリーチャートで16位に入った。",
          sources: [["BARKS", "https://www.barks.jp/news/?id=52338211"]],
        },
        {
          name: "矢島美容室",
          who: ["g:tunnels", "DJ OZMA"],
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
      id: "stage",
      title: "音楽・演劇・ライブで活動するユニット",
      entries: [
        ...entriesOf("stage"),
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
      ],
    },
  ],
  notes: [
    "2組以上の芸人が集まり、売り出し、アイドル活動、音楽、公演などを続けたユニットを選びました。すべてのユニットの一覧ではありません。賞レースに出るために組んだユニットは別の記事で扱っています。",
    "メンバーは主な人だけを載せている場合があります。登録のある人は、現在登録している芸名で載せています。",
    "活動状況は2026年12月31日時点で確認できた内容です。",
  ],
  related: [
    ["/tokushu/race-units/", "賞レースのために結成されたユニット"],
    ["/tokushu/business/", "芸人の飲食店・ブランド"],
    ["/programs/", "番組一覧"],
  ],
}
