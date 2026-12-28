// 芸の種類の定義。詳細パネル（クライアント）からも使うので、データは読み込まない
export const GEI_HREF = "/gei/"
export const geiHref = (slug: string) => `${GEI_HREF}${slug}/`

type TagDef = {
  slug: string
  label: string
  // 一覧ページに添える説明
  about: string
  match: RegExp
  // 語は含むが中身が別のもの
  except?: RegExp
}

export const GEI_TAGS = [
  {
    slug: "manzai",
    label: "漫才",
    about: "2人以上の掛け合いで笑わせる話芸です。",
    match: /漫才/,
  },
  {
    slug: "conte",
    label: "コント",
    about: "役や場面を設定して演じる、芝居仕立ての笑いです。",
    match: /コント/,
    except: /コントロール|コントラ/,
  },
  {
    slug: "pin",
    label: "ピンネタ",
    about: "1人で演じるネタです。",
    match: /ピン(芸|ネタ)|[一1]人(コント|芸|ネタ|漫才)/,
  },
  {
    slug: "mandan",
    label: "漫談",
    about: "1人のしゃべりで聞かせる話芸です。",
    match: /漫談|スタンダップ/,
  },
  {
    slug: "monomane",
    label: "モノマネ",
    about: "有名人や身近な人、動物や音などをまねる芸です。",
    match: /モノマネ|ものまね|物真似|物まね|声帯模写|形態模写|歌マネ|歌まね/,
  },
  {
    slug: "utaneta",
    label: "歌ネタ",
    about: "歌や楽器の演奏を使ったネタです。",
    match:
      /歌ネタ|歌ねた|音楽ネタ|音ネタ|音楽コント|替え歌|(ギター|ウクレレ|ピアノ|歌謡|音楽|三味線)漫[談才]|音曲|コミックソング|弾き語り|コミックバンド|ボーイズ芸/,
  },
  {
    slug: "rhythm",
    label: "リズムネタ",
    about: "一定のリズムや踊りに乗せて演じるネタです。",
    match: /リズムネタ|リズム(芸|漫才|コント)|ダンスネタ|踊りネタ/,
  },
  {
    slug: "flip",
    label: "フリップ芸",
    about: "絵や文字を書いたフリップをめくりながら進めるネタです。",
    match: /フリップ|紙芝居|スケッチブック/,
    except: /フリップフロップ/,
  },
  {
    slug: "gag",
    label: "ギャグ",
    about: "短い動きや言葉で笑わせる、一発ギャグなどの芸です。",
    match: /ギャグ/,
    except: /漫画|マンガ/,
  },
  {
    slug: "aruaru",
    label: "あるあるネタ",
    about: "誰もが思い当たる出来事を取り上げるネタです。",
    match: /あるある/,
  },
  {
    slug: "ogiri",
    label: "大喜利",
    about: "出されたお題に、その場で面白い答えを返す芸です。",
    match: /大喜利/,
  },
  {
    slug: "character",
    label: "キャラクター芸",
    about: "扮装や口調で架空の人物になりきって演じる芸です。",
    match: /キャラ(クター)?(芸|ネタ|コント|漫談)|なりきり|女装/,
  },
  {
    slug: "rakugo",
    label: "落語",
    about: "座って1人で何役も演じ分ける、伝統的な話芸です。",
    match: /落語|噺家/,
  },
  {
    slug: "kodan",
    label: "講談・浪曲",
    about: "物語を調子をつけて読み、うたい語る伝統的な話芸です。",
    match: /講談|浪曲|浪花節/,
  },
  {
    slug: "kigeki",
    label: "喜劇・新喜劇",
    about: "吉本新喜劇など、大勢で演じる舞台の笑いです。",
    match: /喜劇/,
  },
  {
    slug: "magic",
    label: "手品・マジック",
    about: "手品や奇術、それを使ったネタです。",
    match: /手品|マジック|マジシャン|奇術/,
    except: /ギャザリング/,
  },
  {
    slug: "daidogei",
    label: "大道芸・曲芸",
    about: "ジャグリングや曲芸、パントマイムなど、体や道具を使う芸です。",
    match: /大道芸|曲芸|ジャグ(リング|ラー)|太神楽|パントマイム|マイム芸/,
  },
  {
    slug: "fukuwajutsu",
    label: "腹話術",
    about: "人形と会話しているように見せる芸です。",
    match: /腹話術/,
  },
] as const satisfies readonly TagDef[]

export type GeiSlug = (typeof GEI_TAGS)[number]["slug"]
export type GeiTag = TagDef & { slug: GeiSlug }
const TAGS: readonly GeiTag[] = GEI_TAGS
export const geiTagBySlug = new Map(TAGS.map((t) => [t.slug, t]))

export const geiTagsIn = (text: string) => {
  const s = text.normalize("NFKC")
  return TAGS.filter((t) => t.match.test(s) && !t.except?.test(s)).map(
    (t) => t.slug
  )
}
