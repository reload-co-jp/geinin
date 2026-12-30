import type { Feature } from "@/app/tokushu/feature"

export const feature: Feature = {
  href: "/tokushu/race-units/",
  title:
    "賞レースのために結成された芸人ユニットまとめ｜おいでやすこが・しんみ・最高の人間",
  label: "賞レースのユニット",
  description:
    "普段は別々に活動する芸人が、M-1グランプリやキングオブコントに挑むために組んだユニットを特集。準優勝のおいでやすこが、2026年のM-1で決勝に進んだしんみ、キングオブコント決勝の最高の人間などを、結成のきっかけと成績とともに紹介します。",
  published: "2026-12-23",
  lead: "普段はピン芸人として、あるいは別のコンビで活動する芸人が、賞レースに出るために手を組む。そんなユニットの結成のきっかけと成績をまとめました。",
  points: [
    "決勝に進んだのは3組。M-1グランプリのおいでやすこが（2020年2位）としんみ（2026年10位）、キングオブコントの最高の人間（2022年6位）",
    "キングオブコントは2021年にプロ同士の即席ユニットの出場を解禁。その年は4組が準決勝に進んだ",
    "2026年のM-1グランプリでは、しんみ・少女仮面・4000の3組が準決勝に進んだ",
  ],
  sections: [
    {
      id: "finalists",
      title: "決勝に進んだユニット",
      entries: [
        {
          name: "おいでやすこが",
          who: ["g:oideyasukoga", "p:y3373", "p:y6708"],
          meta: "M-1グランプリ2020 2位 / キングオブコント2021 準決勝",
          body: "ピン芸人同士のユニット。2019年8月に大宮のライブで、くじ引きで即席コンビを組んだのが始まり。同年のM-1は3回戦で敗退したが、翌2020年にファーストラウンドを1位で通過して準優勝した。",
          sources: [
            [
              "Wikipedia「おいでやすこが」",
              "https://ja.wikipedia.org/wiki/%E3%81%8A%E3%81%84%E3%81%A7%E3%82%84%E3%81%99%E3%81%93%E3%81%8C",
            ],
            ["M-1グランプリ公式", "https://www.m-1gp.com/combi/11080.html"],
          ],
        },
        {
          name: "しんみ",
          who: [
            "g:jinrikisha-m1-42928",
            "p:jinrikisha-nagatakeisuke",
            "p:jinrikisha-morimotoshintaro",
          ],
          meta: "M-1グランプリ2026 10位",
          body: "2026年4月のトンツカタンの解散ライブの日に、永田敬介が森本しんたろうを「M-1に一緒に出よう」と誘った。森本は一度返事を保留し、7月下旬に再び誘われて結成を決めた。結成から約4か月での決勝進出だった。",
          sources: [
            [
              "東洋経済オンライン（Yahoo!ニュース）",
              "https://news.yahoo.co.jp/articles/88ad670904369ff9996d1bdd15f8670be095e659",
            ],
            ["M-1グランプリ公式", "https://www.m-1gp.com/combi/42928.html"],
          ],
        },
        {
          name: "最高の人間",
          who: ["g:saikononingen", "p:yoshizumi", "p:okanoyoichi"],
          meta: "キングオブコント2022 6位",
          body: "同じ事務所のピン芸人2人が2022年に結成。芸歴制限でR-1グランプリに出られなくなった岡野を、事務所や作家に背中を押された吉住が誘った。即席ユニットとしてキングオブコントで初めて決勝に進んだ。",
          sources: [
            [
              "Wikipedia「最高の人間」",
              "https://ja.wikipedia.org/wiki/%E6%9C%80%E9%AB%98%E3%81%AE%E4%BA%BA%E9%96%93",
            ],
          ],
        },
      ],
    },
    {
      id: "semifinalists",
      title: "準決勝に進んだユニット",
      entries: [
        {
          name: "トゥリオ／ドゥリオ",
          who: [
            "g:duurio",
            "p:satsumakawa",
            "p:maseki-249-2",
            "p:ohtapro-stretchees-2",
          ],
          meta: "キングオブコント2024・2025・2026 準決勝",
          body: "サツマカワRPG、ひつじねいりの松村祥維、ストレッチーズの高木貫太によるトリオ。「トゥリオ」として2年続けて準決勝に進み、2025年11月に解散ライブを開催。2026年2月に同じ3人で「ドゥリオ」を名乗り、3年連続の準決勝進出を果たした。",
          sources: [
            [
              "高木貫太 X",
              "https://x.com/komekami2010/status/2025818243865383118",
            ],
            [
              "#お笑いビデオ備忘録",
              "https://sugaya03.hatenablog.jp/entry/2026/08/17/230811",
            ],
          ],
        },
        {
          name: "少女仮面",
          who: ["g:yoshimoto-m1-40773", "p:y5774", "p:y10838"],
          meta: "M-1グランプリ2026 準決勝",
          body: "元20世紀の木本悠斗と、元家族チャーハンの江頭一馬のユニット。M-1公式サイトの結成日は2026年7月7日で、約5か月で準決勝の舞台に立った。",
          sources: [
            ["M-1グランプリ公式", "https://www.m-1gp.com/combi/40773.html"],
          ],
        },
        {
          name: "4000",
          who: ["g:kanibubble-m1-35885", "g:dau90000"],
          meta: "M-1グランプリ2025 準々決勝 / M-1グランプリ2026 準決勝",
          body: "8人組のダウ90000に所属する蓮見翔と吉原怜那の漫才コンビ。2024年12月に結成し、2年目の挑戦で準決勝に進んだ。",
          sources: [
            ["M-1グランプリ公式", "https://www.m-1gp.com/combi/35885.html"],
          ],
        },
        {
          name: "連合稽古",
          who: [
            "g:rengoukeiko",
            "p:akatsu",
            "g:y4409",
            "p:y8830",
            "p:kashunattsu",
          ],
          meta: "キングオブコント2023 準決勝",
          body: "相撲芸人のあかつが率いる大人数のユニット。キンボシ、めっちゃ、ゆんぼだんぷのカシューナッツが参加し、準決勝では体格を生かしたカラオケのコントを演じた。",
          sources: [
            ["FANY Magazine", "https://magazine.fany.lol/122588/"],
            ["dogu219（note）", "https://note.com/dogu219/n/nafc622824386"],
          ],
        },
        {
          name: "チョコンヌ",
          who: ["g:chokonnu", "g:y2667", "g:y2735"],
          meta: "キングオブコント2021 準決勝",
          body: "2014年王者のシソンヌと同年準優勝のチョコレートプラネットが組んだ4人組。2010年から続くユニットで、出場が解禁された2021年に「今年限りの挑戦」として参戦した。",
          sources: [
            ["TVガイドWeb", "https://www.tvguide.or.jp/news/news-933489/"],
            ["ORICON NEWS", "https://www.oricon.co.jp/news/2198459/full/"],
          ],
        },
        {
          name: "マンプクトリオ",
          who: ["p:matsumotoclub", "p:sma-n059", "p:sma-n029"],
          meta: "キングオブコント2021 準決勝 / M-1グランプリ2025 3回戦",
          body: "ピン芸人3人のユニット。もじゃとしゃばぞうの2人で出る予定だったところに、マツモトクラブが加わった。その後もM-1に2025年、2026年と出場している。",
          sources: [
            [
              "DelayMania",
              "https://delaymania.com/202107/entame/koc-2021-unit/",
            ],
            ["M-1グランプリ公式", "https://www.m-1gp.com/combi/39442.html"],
          ],
        },
        {
          name: "ヤギとひつじ",
          who: ["g:yagitohitsuji", "p:y703", "p:y711"],
          meta: "キングオブコント2021 準決勝",
          body: "間寛平と村上ショージのベテラン2人によるユニット。明石家さんまに「キングオブコントに出たら」と勧められたのがきっかけだった。",
          sources: [
            [
              "DelayMania",
              "https://delaymania.com/202107/entame/koc-2021-unit/",
            ],
          ],
        },
      ],
    },
    {
      id: "challengers",
      title: "話題を集めた挑戦",
      lead: "準決勝には届かなかったものの、出場表明や活動で注目されたユニットです。",
      entries: [
        {
          name: "怪奇！YesどんぐりRPG",
          who: ["p:yesakito", "p:kdash-donguri-takeshi", "p:satsumakawa"],
          meta: "M-1グランプリ2021・2022 準々決勝",
          body: "ギャグを得意とするピン芸人3人のユニット。2018年から2024年までM-1に出場を続けた。2026年10月に解散を発表し、12月13日に新宿文化センターで解散ライブを開いた。",
          sources: [
            ["お笑いナタリー", "https://natalie.mu/owarai/news/693080"],
            ["M-1グランプリ公式", "https://www.m-1gp.com/combi/8345.html"],
          ],
        },
        {
          name: "ガンバレルーやんレトリィバァ",
          who: ["p:y5100", "g:y6424"],
          meta: "キングオブコント2021 出場",
          body: "THE WとR-1グランプリの両方で優勝したゆりやんレトリィバァが、ガンバレルーヤと組んだ3人組。",
          sources: [
            ["TVガイドWeb", "https://www.tvguide.or.jp/news/news-933489/"],
          ],
        },
        {
          name: "アイデンR",
          who: ["g:ohtapro-identity", "p:y3220"],
          meta: "キングオブコント2021 出場",
          body: "野沢雅子のものまねで知られるアイデンティティと、ベジータのものまねのR藤本による3人組。",
          sources: [
            ["TVガイドWeb", "https://www.tvguide.or.jp/news/news-933489/"],
          ],
        },
        {
          name: "おかん",
          who: ["p:y4972", "p:y6450", "勝矢"],
          meta: "キングオブコント2021 出場",
          body: "NSC同期のおばたのお兄さんとひょっこりはんに、俳優の勝矢が加わったトリオ。",
          sources: [
            ["TVガイドWeb", "https://www.tvguide.or.jp/news/news-933489/"],
          ],
        },
        {
          name: "ミクミクサイダー",
          who: ["p:kawamuramiku", "p:morimotocider"],
          meta: "キングオブコント2021 出場",
          body: "ピン芸人の河邑ミクと森本サイダーによる2人組。",
          sources: [
            ["TVガイドWeb", "https://www.tvguide.or.jp/news/news-933489/"],
          ],
        },
        {
          name: "母と母",
          who: ["p:katagirijin", "p:aokisayaka"],
          meta: "キングオブコント2021 出場",
          body: "片桐仁のラジオ番組の企画から生まれた2人組。相方候補10組とコントをして、投票で1位になった青木さやかと組んだ。",
          sources: [
            [
              "DelayMania",
              "https://delaymania.com/202107/entame/koc-2021-unit/",
            ],
          ],
        },
      ],
    },
  ],
  notes: [
    "普段は別の名義で活動する芸人が組み、M-1グランプリかキングオブコントに出場したユニットを対象にしました。すべてのユニットの一覧ではありません。",
    "大会より前からあったユニットや、大きなグループの一部で組んだコンビも、賞レースでの成績が目立つものは含めています。",
    "成績は当サイトの登録データ（大会公式とお笑いナタリーの名簿）と照合しました。",
  ],
  related: [
    ["/races/", "賞レース一覧"],
    ["/tokushu/no-finals/", "決勝未進出の実力者"],
    ["/ranking/semifinals/", "準決勝進出回数ランキング"],
    ["/tokushu/units/", "芸人のユニット・アイドル"],
  ],
}
