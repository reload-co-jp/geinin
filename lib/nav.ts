// サイトの主なページ。ヘッダーのナビとトップの「目的から探す」で共用する
export const NAV = [
  {
    href: "/list/",
    label: "芸人一覧",
    lead: "芸人とコンビを五十音順に並べた一覧",
  },
  {
    href: "/doki/",
    label: "同期",
    lead: "同じ年にデビューした芸人をまとめて見る",
  },
  {
    href: "/age/",
    label: "年齢別",
    lead: "生まれ年から同い年の芸人を探す",
  },
  {
    href: "/birthday/",
    label: "誕生日",
    lead: "今日が誕生日の芸人と日付別の一覧",
  },
  {
    href: "/from/",
    label: "出身地別",
    lead: "都道府県ごとに同郷の芸人を探す",
  },
  {
    href: "/shumi/",
    label: "趣味・特技",
    lead: "野球や料理など同じ趣味の芸人を探す",
  },
  {
    href: "/races/",
    label: "賞レース",
    lead: "歴代の優勝者と決勝の顔ぶれ、順位",
  },
  {
    href: "/ranking/",
    label: "ランキング",
    lead: "決勝進出や優勝の回数が多い芸人",
  },
  {
    href: "/shitei/",
    label: "師弟",
    lead: "師匠から弟子、孫弟子へと続く一門",
  },
  {
    href: "/programs/",
    label: "番組",
    lead: "テレビ番組ごとの出演芸人",
  },
  {
    href: "/agencies/",
    label: "事務所",
    lead: "所属事務所ごとの芸人とコンビ",
  },
  {
    href: "/venues/",
    label: "劇場",
    lead: "会場ごとのライブ日程と出演者",
  },
  {
    href: "/search/",
    label: "検索",
    lead: "芸人名やコンビ名、養成所の期で調べる",
  },
  {
    href: "/graph/",
    label: "相関図",
    lead: "芸人同士のつながりを図でたどる",
  },
] as const

export type NavHref = (typeof NAV)[number]["href"]

export const TOKUSHU_HREF = "/tokushu/"

// ヘッダーに載せていない一覧。全ページのフッターからリンクする
export const FOOTER_NAV = [
  { href: TOKUSHU_HREF, label: "特集記事" },
  { href: "/programs/latest/", label: "最新の番組の出演芸人" },
  { href: "/gei/", label: "芸の種類別" },
  { href: "/nsc/", label: "NSCの期別" },
  { href: "/geireki/", label: "芸歴早見表" },
  { href: "/trio/", label: "トリオ芸人" },
  { href: "/blood/", label: "血液型別" },
  { href: "/races/small/", label: "小さな賞レース" },
  { href: "/ranking/youtube/", label: "YouTube登録者数" },
] as const
