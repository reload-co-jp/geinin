// 趣味・特技別の芸人一覧。吉本興業の公式プロフィールの趣味・特技欄を、語で拾って分類する。
// 拾った語はそのまま載せ、「野球」と「野球観戦」のように意味の違うものは節を分ける
import { score } from "@/app/doki/shared"
import { currentGroups, groupsAmong } from "@/lib/current-groups"
import { db, graph, hobbiesOf } from "@/lib/db"

export const HREF = "/shumi/"
export const topicHref = (slug: string) => `${HREF}${slug}/`

type TopicDef = {
  slug: string
  label: string
  category: string
  match: RegExp
  // 語は含むが中身が別のもの
  except?: RegExp
  // 観戦・応援を別の節に分ける（スポーツ・公営競技でないもの）
  watch?: boolean
  // ほかの種類をまとめたもの。重なるのが当たり前なので、種類の数や組み合わせの集計には入れない
  umbrella?: boolean
}
const MIMIC = /モノマネ|ものまね|物真似|模写|あるある/

const SPORTS = "スポーツ・運動"
const GAMES = "ゲーム・勝負事"
const MUSIC = "音楽・表現"
const CULTURE = "映画・読書・漫画"
const LIFE = "暮らし・レジャー"
const EXPERT = "こだわり・くわしい分野"
export const CATEGORIES = [SPORTS, GAMES, MUSIC, CULTURE, LIFE, EXPERT]

const DEFS: TopicDef[] = [
  {
    slug: "yakyu",
    label: "野球",
    category: SPORTS,
    match: /野球|ソフトボール|タイガース|カープ/,
    except: /ゲーム|盤|実況/,
    watch: true,
  },
  {
    slug: "soccer",
    label: "サッカー・フットサル",
    category: SPORTS,
    match: /サッカー|フットサル/,
    except: /ゲーム|くじ|少林/,
    watch: true,
  },
  {
    slug: "basketball",
    label: "バスケットボール",
    category: SPORTS,
    match: /バスケ|NBA/,
    watch: true,
  },
  {
    slug: "tennis",
    label: "テニス・卓球・バドミントン",
    category: SPORTS,
    match: /テニス|卓球|バドミントン/,
    except: /実況/,
    watch: true,
  },
  { slug: "golf", label: "ゴルフ", category: SPORTS, match: /ゴルフ/ },
  {
    slug: "budo",
    label: "格闘技・武道",
    category: SPORTS,
    match:
      /格闘技|柔道|空手|剣道|ボクシング|レスリング|拳法|合気道|柔術|ムエタイ/,
    except: /格闘技界/,
    watch: true,
  },
  {
    slug: "prowrestling",
    label: "プロレス",
    category: SPORTS,
    match: /プロレス/,
  },
  {
    slug: "marathon",
    label: "マラソン・ランニング",
    category: SPORTS,
    match: /マラソン|(?<!プ)ランニング|ジョギング|駅伝/,
    except: /マイム/,
    watch: true,
  },
  {
    slug: "kintore",
    label: "筋トレ",
    category: SPORTS,
    match: /筋トレ|トレーニング/,
  },
  {
    slug: "mahjong",
    label: "麻雀",
    category: GAMES,
    match: /麻雀|マージャン/,
  },
  { slug: "shogi", label: "将棋・囲碁", category: GAMES, match: /将棋|囲碁/ },
  {
    slug: "keiba",
    label: "競馬・ボートレース・競輪",
    category: GAMES,
    match: /競馬|競艇|ボートレース|競輪|オートレース/,
  },
  {
    slug: "pachinko",
    label: "パチンコ・スロット",
    category: GAMES,
    match: /パチンコ|パチスロ|スロット/,
  },
  {
    slug: "gamble",
    label: "ギャンブル",
    category: GAMES,
    match:
      /ギャンブル|カジノ|ポーカー|宝くじ|競馬|競艇|ボートレース|競輪|オートレース|パチンコ|パチスロ|スロット/,
    umbrella: true,
  },
  {
    slug: "game",
    label: "ゲーム",
    category: GAMES,
    match: /ゲーム|スマブラ|ドラクエ|テトリス|ポケモン/,
    except:
      /スローンズ|サバイバル|クレーン|脱出|ボード|カード|人狼|メダル|連想|歌|描/,
  },
  {
    slug: "guitar",
    label: "ギター",
    category: MUSIC,
    match: /ギター/,
    except: /エアギター/,
  },
  {
    slug: "piano",
    label: "ピアノ",
    category: MUSIC,
    match: /ピアノ/,
  },
  {
    slug: "uta",
    label: "歌・カラオケ",
    category: MUSIC,
    match: /カラオケ|歌/,
    except: /短歌|歌舞伎|歌川|和歌|歌詞|歌劇|歌ネタ|歌マネ/,
  },
  {
    slug: "dance",
    label: "ダンス",
    category: MUSIC,
    match: /ダンス|バレエ|舞踊|フラメンコ|踊/,
  },
  {
    slug: "illust",
    label: "イラスト・絵",
    category: MUSIC,
    match: /イラスト|絵|漫画を描|マンガが描/,
    except: /絵本|浮世絵|ダジャレ|コレクター|お宝/,
  },
  {
    slug: "monomane",
    label: "モノマネ",
    category: MUSIC,
    match: /モノマネ|ものまね|物真似|声帯模写/,
  },
  {
    slug: "magic",
    label: "マジック・ジャグリング・けん玉",
    category: MUSIC,
    match: /マジック|手品|ジャグリング|けん玉|バルーンアート/,
    except: /ギャザリング/,
  },
  { slug: "movie", label: "映画", category: CULTURE, match: /映画/ },
  {
    slug: "manga",
    label: "漫画・アニメ",
    category: CULTURE,
    match: /アニメ|漫画|マンガ/,
  },
  { slug: "dokusho", label: "読書", category: CULTURE, match: /読書|小説/ },
  {
    slug: "gogaku",
    label: "英語・外国語",
    category: CULTURE,
    match:
      /英語|英会話|(?:中国|韓国|フランス|ドイツ|スペイン|タイ|インドネシア|ミャンマー|ポルトガル|イタリア|ロシア)語/,
    except: /クイズ|落語/,
  },
  {
    slug: "ryori",
    label: "料理",
    category: LIFE,
    match: /料理|パン作り|お菓子作り|パスタ作り|調理師|自炊/,
    except: /食べ|激辛料理|写真/,
  },
  {
    slug: "sake",
    label: "お酒",
    category: LIFE,
    match: /酒|ワイン|ビール|飲み歩き/,
    except: /客引き/,
  },
  {
    slug: "sauna",
    label: "サウナ・銭湯・温泉",
    category: LIFE,
    match: /サウナ|銭湯|温泉/,
  },
  { slug: "tsuri", label: "釣り", category: LIFE, match: /釣り/ },
  {
    slug: "bike",
    label: "バイク",
    category: LIFE,
    match: /バイク|ツーリング/,
    except: /ロードバイク|ランバイク|水上/,
  },
  {
    slug: "camp",
    label: "キャンプ・アウトドア",
    category: LIFE,
    match: /キャンプ|アウトドア|登山/,
    except: /料理|プロ野球|ファイヤー/,
  },
  {
    slug: "gourmet",
    label: "グルメ・食べ歩き",
    category: LIFE,
    match: /食べ歩き|グルメ|カフェ|喫茶|ラーメン|カレー|スイーツ/,
    except:
      /漫画|作り|づくり|ミルクティー|エスカレーター|カラオケ|ネットカフェ|再現|寿司|店員/,
  },
  {
    slug: "ryoko",
    label: "旅行",
    category: LIFE,
    match: /旅/,
    except: /旅館|温泉|旅人/,
  },
  {
    slug: "pet",
    label: "犬・猫・動物",
    category: LIFE,
    match: /犬|猫|(?<!トラン)(?<!パ)ペット|動物/,
    except:
      /鳴き|威嚇|表現|マペット|カーペット|ペットボトル|動物占い|犬かき|バルーン|お面|性行為/,
  },
  {
    slug: "soji",
    label: "掃除・DIY",
    category: LIFE,
    match: /掃除|片付け|収納|洗濯|DIY/,
    except: /ペットボトル/,
  },
  {
    slug: "kaden",
    label: "家電・パソコン",
    category: EXPERT,
    match: /家電|電化製品|ガジェット|パソコン|オーディオ|iPhone|プログラミング/,
    except: /ゲーム/,
  },
  {
    slug: "biyo",
    label: "美容・コスメ",
    category: EXPERT,
    match: /美容|コスメ|メイク|化粧|スキンケア|美肌|エステ|ネイル/,
    except: /美容院|美容整形|リメイク|ホクロメイク/,
  },
  {
    slug: "fashion",
    label: "ファッション",
    category: EXPERT,
    match: /ファッション|洋服|古着|スニーカー|コーディネート/,
  },
  {
    slug: "kuruma",
    label: "車・ドライブ",
    category: EXPERT,
    match: /車|ドライブ|カーレース|モータースポーツ/,
    except:
      /電車|列車|汽車|一輪車|自転車|三輪車|車椅子|車いす|車庫|駐車場|車掌|車内|風車|水車|歯車|台車|人力車|肩車|バイク/,
  },
  {
    slug: "tetsudo",
    label: "鉄道",
    category: EXPERT,
    match: /鉄道|電車|乗り鉄|撮り鉄/,
  },
  {
    slug: "camera",
    label: "カメラ・写真",
    category: EXPERT,
    match: /カメラ|写真/,
    except: /顔写真|自撮り|ように写真|写真で|カメラ目線|比較写真|画像/,
  },
  {
    slug: "idol",
    label: "アイドル",
    category: EXPERT,
    match: /アイドル|ハロプロ|AKB|坂46/,
    except: /ダンス|舞台|の部分|アイドル級/,
  },
  {
    slug: "rekishi",
    label: "歴史・城",
    category: EXPERT,
    match: /歴史|城|戦国|幕末/,
    except: /ギャル|茨城|宮城|城島|根城/,
  },
  {
    slug: "kaidan",
    label: "怪談・占い",
    category: EXPERT,
    match: /怪談|心霊|オカルト|都市伝説|占い|手相/,
  },
]

const WATCH = /観戦|鑑賞|観賞|鑑戦|応援|ファン|サポーター|観ること|[観見]る/
const CHUNK_WATCH = /(?:観戦|鑑賞|観賞)$/

// 括弧の数を合わせる（公式の表記が項目の途中で切れていることがある）。
// 閉じ括弧だけ残っているときは、その前は別の項目の補足なので落とす
const balance = (s: string) => {
  const open = s.split("(").length
  const close = s.split(")").length
  return close > open
    ? s.slice(s.indexOf(")") + 1).trim() || s.replace(")", "")
    : s + ")".repeat(Math.max(0, open - close))
}

type Word = { text: string; watch: boolean }
// 「バスケ・サッカー観戦」「野球 カラオケ」のように並べて書かれた項目を、括弧の外で分ける
export const wordsOf = (item: string): Word[] =>
  item
    .normalize("NFKC")
    .split(/\s+(?![^(]*\))/)
    .flatMap((chunk) => {
      const watch = CHUNK_WATCH.test(chunk)
      return chunk
        .split(/[・、。](?![^(]*\))/)
        .map((t) => balance(t.trim()))
        .filter(Boolean)
        .map((text) => ({ text, watch: watch || WATCH.test(text) }))
    })

const people = db.people.flatMap((p) => {
  const h = hobbiesOf(p)
  if (
    !h ||
    !(h.hobbies.length || h.skills.length) ||
    ["deceased", "retired"].includes(p.activity_status ?? "")
  )
    return []
  const id = `p:${p.id}`
  return [
    {
      id,
      name: p.name,
      photo: graph.nodes.get(id)?.photo ?? null,
      group: currentGroups(id)[0]?.name ?? null,
      score: score(id),
      hobbies: h.hobbies.flatMap(wordsOf),
      skills: h.skills.flatMap(wordsOf),
    },
  ]
})
export const total = people.length

export type Member = {
  id: string
  name: string
  photo: string | null
  group: string | null
  // 公式プロフィールの表記。words は両方を合わせたもの
  words: string[]
  skills: string[]
  hobbies: string[]
}
export type Section = { key: string; title: string; members: Member[] }

const build = (t: TopicDef) => {
  const hit = (w: Word) =>
    t.match.test(w.text) &&
    !t.except?.test(w.text) &&
    (t.slug === "monomane" || !MIMIC.test(w.text))
  const sections: Record<"skill" | "hobby" | "watch", Member[]> = {
    skill: [],
    hobby: [],
    watch: [],
  }
  for (const p of people.toSorted(
    (a, b) => b.score - a.score || (a.id < b.id ? -1 : 1)
  )) {
    const skills = p.skills.filter(hit)
    const hobbies = p.hobbies.filter(hit)
    const all = [...skills, ...hobbies]
    if (!all.length) continue
    const plays = (w: Word) => !t.watch || !w.watch
    const key = skills.some(plays)
      ? "skill"
      : hobbies.some(plays)
        ? "hobby"
        : "watch"
    sections[key].push({
      id: p.id,
      name: p.name,
      photo: p.photo,
      group: p.group,
      words: [...new Set(all.map((w) => w.text))],
      skills: [...new Set(skills.map((w) => w.text))],
      hobbies: [...new Set(hobbies.map((w) => w.text))],
    })
  }
  const members = [...sections.skill, ...sections.hobby, ...sections.watch]
  return {
    ...t,
    members,
    sections: (
      [
        ["skill", `${t.label}が特技の芸人`],
        ["hobby", `${t.label}が趣味の芸人`],
        ["watch", `${t.label}の観戦・応援が趣味の芸人`],
      ] as const
    )
      .map(([key, title]) => ({ key, title, members: sections[key] }))
      .filter((s) => s.members.length > 0) as Section[],
    // 同じ趣味・特技のメンバーが2人以上いる組
    groups: groupsAmong(members),
  }
}
export const topics = DEFS.map(build)
export type Topic = (typeof topics)[number]
export const topicBySlug = new Map(topics.map((t) => [t.slug, t]))

// 芸人から種類を引く。まとめの種類は、元の種類に入っているので含めない
const topicsByPerson = new Map<string, Topic[]>()
for (const t of topics.filter((x) => !x.umbrella))
  for (const m of t.members)
    topicsByPerson.set(m.id, [...(topicsByPerson.get(m.id) ?? []), t])
export const topicsOf = (id: string) => topicsByPerson.get(id) ?? []
