import { parseRfc822, type NewsArticle, type NewsEntry } from "@/lib/news"
import type { Live } from "@/lib/lives"

// トップページの「いまの芸人」まわり（最新ニュース・話題の芸人・直近のライブ・誕生日）。
// どれもビルド時に登録データから組み立てる純粋な関数

export type LatestArticle = {
  title: string // 末尾の「 - 提供元」を除いた見出し
  link: string
  date: string // YYYY-MM-DD
  source: string
  nodes: string[] // 記事に関係するノードID（見出しに名前のある芸人・コンビ）
}

// Google News の見出しは「本文 - 提供元」の形なので提供元を落とす
export const headline = (title: string, source: string) => {
  const suffix = ` - ${source}`
  return title.endsWith(suffix) ? title.slice(0, -suffix.length).trim() : title
}

// トップに並べる記事は人物ページより厳しく選ぶ。名前の長さに関係なく、見出しに
// 関係者名かお笑いならではの語がある記事だけを残す（「しましょう」のような
// 一般的な語と同じ名前や、「ライブ」「ネタ」だけで一致する別分野の記事を除く）
const STRONG_WORDS = [
  "芸人",
  "お笑い",
  "漫才",
  "コント",
  "コンビ",
  "トリオ",
  "M-1",
  "キングオブコント",
  "R-1",
  "THE W",
  "THE SECOND",
  "吉本",
  "よしもと",
  "NSC",
  "相方",
]
export const strictNews = (
  items: NewsArticle[],
  name: string,
  related: string[] = []
) => {
  const n = name.normalize("NFKC")
  const context = [...related, ...STRONG_WORDS]
    .map((w) => w.normalize("NFKC"))
    .filter((w) => w && w !== n && !n.includes(w))
  return items.filter((a) => {
    const t = a.title.normalize("NFKC")
    return n && t.includes(n) && context.some((w) => t.includes(w))
  })
}

// 文字種。名前の前後が同じ文字種で続いていれば別の語の一部とみなす
// （「堂安律」の「律」、「みやぞん」の「みや」）
const scriptOf = (c: string | undefined) =>
  !c
    ? null
    : /[ァ-ヺー]/.test(c)
      ? "katakana"
      : /[ぁ-ゖ]/.test(c)
        ? "hiragana"
        : /[\p{Script=Han}々]/u.test(c)
          ? "kanji"
          : /[A-Za-z]/.test(c)
            ? "latin"
            : null
const standsAlone = (title: string, name: string) => {
  for (let i = title.indexOf(name); i >= 0; i = title.indexOf(name, i + 1)) {
    const before = scriptOf(title[i - 1])
    const after = scriptOf(title[i + name.length])
    if (
      (!before || before !== scriptOf(name[0])) &&
      (!after || after !== scriptOf(name.at(-1)))
    )
      return true
  }
  return false
}
// これ以上の長さの名前は、ほかの語と紛れにくい
const DISTINCT_LENGTH = 5
// 「コンビ」「トリオ」はスポーツや音楽の記事にも出るので、短い名前の根拠にはしない
const COMEDY_ONLY = STRONG_WORDS.filter((w) => w !== "コンビ" && w !== "トリオ")

// 出身地・生まれ年のまとめに載せる記事の判定。strictNews を通った記事にも「サッカー」
// 「ともだち」のような一般語と同じ名前の芸人が混ざるので、短い名前はさらに根拠を求める
// - 相方・コンビ名が見出しに一緒にある
// - または、単独の語として出ていて、お笑いの語があり、知られた名義（known）である。
//   コンビの一員（inGroup）は、名字や下の名前だけの芸名が多いのでこちらでは認めない
export const surelyAbout = (
  title: string,
  who: { name: string; partners: string[]; inGroup: boolean; known: boolean }
) => {
  const t = title.normalize("NFKC")
  const name = who.name.normalize("NFKC")
  if (!t.includes(name)) return false
  if ([...name].length >= DISTINCT_LENGTH) return true
  const partners = who.partners
    .map((p) => p.normalize("NFKC"))
    .filter((p) => [...p].length >= 2 && !p.includes(name) && !name.includes(p))
  // 「霜降り明星粗品」のように続けて書かれていても名前を切り出せるようにする
  const rest = partners.reduce((s, p) => s.replaceAll(p, " "), t)
  if (!standsAlone(rest, name)) return false
  return (
    partners.some((p) =>
      [...p].length >= DISTINCT_LENGTH ? t.includes(p) : standsAlone(t, p)
    ) ||
    (who.known && !who.inGroup && COMEDY_ONLY.some((w) => t.includes(w)))
  )
}

// 転載先で末尾に「（お笑いナタリー）」などが付いた同じ記事もまとめる
const dedupKey = (title: string) =>
  title
    .normalize("NFKC")
    .replace(/\([^()]*\)$/, "")
    .replace(/\s+/g, "")

// ノードごとの記事を 1 本のタイムラインにまとめる。同じ記事は 1 件にし、関係ノードを集める。
// relevant は本人の記事だけを残す絞り込み（strictNews を渡す）
export const mergeNews = (
  entries: Iterable<[string, NewsEntry]>,
  relevant: (nodeId: string, items: NewsArticle[]) => NewsArticle[]
): LatestArticle[] => {
  const byKey = new Map<string, LatestArticle>()
  for (const [nodeId, entry] of entries) {
    for (const a of relevant(nodeId, entry.items)) {
      const date = parseRfc822(a.pubDate)
      if (!date) continue
      const title = headline(a.title, a.source)
      const key = dedupKey(title)
      const found = byKey.get(key)
      if (found) {
        if (!found.nodes.includes(nodeId)) found.nodes.push(nodeId)
      } else {
        byKey.set(key, {
          title,
          link: a.link,
          date,
          source: a.source,
          nodes: [nodeId],
        })
      }
    }
  }
  return [...byKey.values()].toSorted(
    (a, b) => b.date.localeCompare(a.date) || b.nodes.length - a.nodes.length
  )
}

const DAY = 24 * 60 * 60 * 1000
const daysBefore = (date: string, days: number) =>
  new Date(new Date(date).getTime() - days * DAY).toISOString().slice(0, 10)

// 話題の芸人: 最新記事の日付から days 日以内に見出しに出た回数の多い順。
// 写真のある芸人を優先し、同数なら新しい記事のある方を上にする
export const buzzing = (
  articles: LatestArticle[],
  opts: { days: number; hasPhoto: (nodeId: string) => boolean }
) => {
  const newest = articles[0]?.date
  if (!newest) return []
  const from = daysBefore(newest, opts.days)
  const stats = new Map<string, { count: number; latest: LatestArticle }>()
  for (const a of articles) {
    if (a.date < from) break
    for (const id of a.nodes) {
      const s = stats.get(id)
      if (s) s.count++
      else stats.set(id, { count: 1, latest: a })
    }
  }
  return [...stats]
    .map(([id, s]) => ({ id, ...s }))
    .toSorted(
      (a, b) =>
        Number(opts.hasPhoto(b.id)) - Number(opts.hasPhoto(a.id)) ||
        b.count - a.count ||
        b.latest.date.localeCompare(a.latest.date)
    )
}

// 今日から days 日分の公演。日ごとに、知られた出演者の多い公演から並べる
export const upcomingLives = (
  lives: Live[],
  opts: { today: string; days: number; score: (nodeId: string) => number }
) => {
  const until = daysBefore(opts.today, -opts.days)
  const score = (l: Live) => l.cast.reduce((s, id) => s + opts.score(id), 0)
  return Map.groupBy(
    lives
      .filter((l) => l.date >= opts.today && l.date < until && l.cast.length)
      .toSorted(
        (a, b) =>
          a.date.localeCompare(b.date) ||
          score(b) - score(a) ||
          (a.start ?? "").localeCompare(b.start ?? "")
      ),
    (l) => l.date
  )
}

// birth_date が「YYYY-MM-DD」の人のうち、月日が today と同じ人
export const birthdaysOn = <T extends { birth_date: string | null }>(
  people: T[],
  today: string
) =>
  people.filter(
    (p) =>
      /^\d{4}-\d{2}-\d{2}$/.test(p.birth_date ?? "") &&
      p.birth_date!.slice(5) === today.slice(5)
  )

// 満年齢
export const ageOn = (birth: string, today: string) =>
  Number(today.slice(0, 4)) -
  Number(birth.slice(0, 4)) -
  (today.slice(5) < birth.slice(5) ? 1 : 0)

const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"]
// "2026-12-11" → "12/11(金)"
export const shortDate = (date: string) => {
  const d = new Date(`${date}T00:00:00Z`)
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()}(${WEEKDAYS[d.getUTCDay()]})`
}
