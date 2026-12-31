// scripts/collect-program-info.ts が Wikipedia 日本語版の番組記事の基礎情報（Infobox）から
// 集めた、テレビ番組ごとの事実項目（局・放送期間・司会者など）。二次情報・未照合。本文は転載しない
import { normalize } from "@/lib/graph"
import { cleanWikitext, type ProgramsDump } from "@/lib/programs"

// 放送の区切り（特番時代・レギュラー時代など）。区切りの無い番組は1件だけ
export type ProgramRun = {
  label: string | null
  period: string | null
  time: string | null
  count: string | null
}
export type ProgramFacts = {
  // 記事名
  page: string
  genres: string[]
  stations: string[]
  hosts: string[]
  cast: string[]
  narrators: string[]
  runs: ProgramRun[]
  previous: string | null
  next: string | null
}
export type ProgramInfoDump = {
  fetched_at: string
  // data/programs.json の番組名 → 番組記事の事実項目
  programs: Record<string, ProgramFacts>
  // 調べて番組の記事が無かった番組名
  none: string[]
}

// {{…}} の終わりまで。閉じていなければ末尾まで
const templateAt = (text: string, start: number) => {
  let depth = 0
  for (let i = start; i < text.length; i++) {
    if (text.startsWith("{{", i)) {
      depth++
      i++
    } else if (text.startsWith("}}", i)) {
      depth--
      i++
      if (!depth) return text.slice(start + 2, i - 1)
    }
  }
  return text.slice(start + 2)
}

// テンプレートの引数。入れ子のテンプレートとリンクの中の「|」では区切らない
const paramsOf = (body: string) => {
  const parts: string[] = []
  let depth = 0
  let from = 0
  for (let i = 0; i < body.length; i++) {
    const two = body.slice(i, i + 2)
    if (two === "{{" || two === "[[") {
      depth++
      i++
    } else if (two === "}}" || two === "]]") {
      depth--
      i++
    } else if (body[i] === "|" && depth === 0) {
      parts.push(body.slice(from, i))
      from = i + 1
    }
  }
  parts.push(body.slice(from))
  return new Map(
    parts.slice(1).flatMap((p) => {
      const eq = p.indexOf("=")
      return eq < 0 ? [] : [[p.slice(0, eq).trim(), p.slice(eq + 1).trim()]]
    })
  )
}

// 値を行に分ける。<br>・改行・箇条書き・{{Plainlist}} などの一覧をどれも1行ずつにする
const linesOf = (value: string | undefined) =>
  (value ?? "")
    .replace(/<ref[^>]*\/>/g, "")
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/g, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/\{\{\s*(?:small|nowrap|nobr|smaller)\s*\|([^{}]*)\}\}/gi, "$1")
    .replace(
      /\{\{\s*(?:plainlist|ubl|unbulleted list|hlist|flatlist)\s*\|/gi,
      "\n"
    )
    .split(/<br[^>]*>|<\/?(?:div|li|p)[^>]*>|\n/i)
    .map((l) =>
      cleanWikitext(l.replace(/^\s*[*:#]+/, "").replace(/\}\}\s*$/, ""))
    )
    .filter(Boolean)

const one = (value: string | undefined, max = 120) => {
  const t = linesOf(value).join(" ")
  return t && t.length <= max && !/[{}[\]|]/.test(t) ? t : null
}

// 出演者などの名前の一覧。「・」は芸名にも使われるので、それでは区切らない
const names = (value: string | undefined) => [
  ...new Set(
    // 空白だけで並べたリンクは別の名前
    linesOf(value?.replace(/\]\][ \u3000]+(?=\[\[)/g, "]]、"))
      // 「月曜日：」のような見出しと「（2010年まで）」のような注記を外す
      .map((l) => l.replace(/[（(][^（）()]*[）)]?/g, "").trim())
      .flatMap((l) => l.split(/[、,／/]|\s・\s/))
      .map((l) =>
        l
          .replace(/^[^：:]*[：:]/, "")
          .replace(/(?:ほか|\s他|など)$/, "")
          .trim()
      )
      .filter(
        (l) =>
          l.length >= 2 &&
          l.length <= 20 &&
          !/[{}[\]|=<>※【】『』「」]|^\d|\d+(?:組|人|名)|別項|別記|皆さん|週替わり|数名|多数|別人|各界|タレント$|タレントたち|〈|〉|→|^週末|若手|芸人$|メンバー|アナウンサー$|後述|参照|出演者|年度?$|時代$|曜日?$|レギュラー|ゲスト|^(?:司会|進行|MC|解答者|パネラー|アシスタント|下記|以下)/.test(
            l
          )
      )
  ),
]

const BROADCASTER = /テレビ|放送|NHK|TBS|MBS|BS|TOKYO MX|ABEMA|スカパー/

const TEMPLATE = /\{\{\s*(?:基礎情報[ _]*テレビ番組|Infobox[ _]*テレビ番組)/i

// 記事の冒頭（Infobox を含む）から事実項目を取り出す。番組の Infobox が無ければ null
export const parseProgramInfo = (
  page: string,
  wikitext: string
): ProgramFacts | null => {
  const text = wikitext.replace(/<!--[\s\S]*?-->/g, "")
  const start = text.search(TEMPLATE)
  if (start < 0) return null
  const params = paramsOf(templateAt(text, start))
  const get = (...keys: string[]) =>
    keys.map((k) => params.get(k)).find((v) => v)
  const list = (...keys: string[]) => [
    ...new Set(
      linesOf(get(...keys))
        .flatMap((l) => l.split(/\s*[／/、]\s*/))
        .map((l) => l.replace(/[（(][^（）()]*[）)]?/g, "").trim())
        .filter((l) => l.length >= 2 && l.length <= 24 && !/[{}[\]|]/.test(l))
    ),
  ]
  const run = (n: string): ProgramRun => ({
    label: n ? one(get(`番組名${n}`, `ヘッダ${n}`), 60) : null,
    period: one(get(`放送期間${n}`)),
    time: one(get(`放送時間${n}`)),
    count: one(get(`放送回数${n}`), 30),
  })
  const runs = ["", ...Array.from({ length: 12 }, (_, i) => String(i + 1))]
    .map(run)
    .filter((r) => r.period || r.time)
  // 制作の欄や放送局の欄には制作会社・配信サイトも入るので、放送局と分かる名前だけを残す
  const broadcasters = (...keys: string[]) => [
    ...new Set(
      list(...keys)
        .map((s) => s.replace(/(?:。|\s?他)$/, ""))
        .filter(
          (s) =>
            BROADCASTER.test(s) &&
            !/スタジオ|映像|企画|サイト|プロダク|[。）]|まで/.test(s)
        )
    ),
  ]
  const stations = broadcasters("放送局", "放送チャンネル", "制作局", "製作局")
  return {
    page,
    genres: list("ジャンル"),
    stations: stations.length
      ? stations
      : [...broadcasters("製作"), ...broadcasters("制作")].slice(0, 1),
    hosts: names(get("司会者", "司会")),
    cast: names(get("出演者")),
    narrators: names(get("ナレーター")),
    runs,
    previous: one(get("前作"), 60),
    next: one(get("次作"), 60),
  }
}

// 記事が番組名と同じ番組のものか。「オールスター後夜祭」→「オールスター感謝祭」のように
// 別の番組の記事へ転送される番組名があるので、片方がもう片方を含むときだけ同じとみなす
export const isSameProgram = (title: string, page: string) => {
  const [a, b] = [title, page.replace(/ \([^)]*\)$/, "")].map((s) =>
    normalize(s).replace(/[!?~〜。.☆★♪]/g, "")
  )
  return a.length >= 2 && b.length >= 2 && (a.includes(b) || b.includes(a))
}

// 書き方の違う番組名（全角・半角や略称）を1つにまとめる対応。同じ記事の番組か、
// 表記ゆれを除いて同じ番組名なら同じ番組とする。記事名と同じ書き方を残し、無ければ出演者の最も多い書き方を残す
export const programAliases = (
  programs: ProgramsDump,
  info: ProgramInfoDump
): Map<string, string> => {
  const count = new Map<string, number>()
  for (const { items } of Object.values(programs.nodes))
    for (const p of items) count.set(p.title, (count.get(p.title) ?? 0) + 1)
  const pageOfName = new Map(
    Object.entries(info.programs).map(([t, f]) => [normalize(t), f.page])
  )
  const groups = Map.groupBy(
    count.keys(),
    (t) => `${pageOfName.get(normalize(t)) ?? normalize(t)}`
  )
  const aliases = new Map<string, string>()
  for (const titles of groups.values()) {
    if (titles.length < 2) continue
    const page = pageOfName.get(normalize(titles[0]))
    const isPageName = (t: string) =>
      page && normalize(t) === normalize(page.replace(/ \([^)]*\)$/, ""))
        ? 1
        : 0
    const main = titles.toSorted(
      (a, b) =>
        isPageName(b) - isPageName(a) ||
        count.get(b)! - count.get(a)! ||
        (a < b ? -1 : 1)
    )[0]
    for (const t of titles) if (t !== main) aliases.set(t, main)
  }
  return aliases
}

export const applyAliases = (
  programs: ProgramsDump,
  aliases: Map<string, string>
): ProgramsDump => ({
  ...programs,
  nodes: Object.fromEntries(
    Object.entries(programs.nodes).map(([id, { page, items }]) => {
      const merged = new Map<string, (typeof items)[number]>()
      for (const p of items) {
        const title = aliases.get(p.title) ?? p.title
        const old = merged.get(title)
        // 同じ番組が2行あれば、時期の書かれた方を残す
        if (!old || (!/\d/.test(old.note ?? "") && /\d/.test(p.note ?? "")))
          merged.set(title, { ...p, title })
      }
      return [id, { page, items: [...merged.values()] }]
    })
  ),
})

// 全体の放送期間。区切りごとに分かれている番組は、最初の始まりから最後の終わりまでの年で表す
export const factPeriod = ({ runs }: ProgramFacts): string | null => {
  const periods = runs.flatMap((r) => (r.period ? [r.period] : []))
  // 区切りのない欄に1つの期間だけが書かれていれば、日付まで分かるそのままの表記を使う
  const whole = runs.find((r) => !r.label && r.period)?.period
  if (whole && whole.length <= 40) return whole
  const years = periods
    .flatMap((p) => [...p.matchAll(/(?:19|20)\d{2}(?=年)/g)])
    .map(Number)
  if (!years.length) return null
  const [from, to] = [Math.min(...years), Math.max(...years)]
  if (periods.some(isOngoing)) return `${from}年 -`
  return from === to ? `${from}年` : `${from}年 - ${to}年`
}

// 「2003年4月16日 -」「放送中」のように、終わりの書かれていない期間
export const isOngoing = (period: string) =>
  /放送中|現在/.test(period) ||
  /[-–〜～]\s*(?:[（(][^（）()]*[）)])?$/.test(period)

// 出演の登録が2組でも検索に残すだけの事実があるか。放送時期に加えて、
// 出演者（司会者を含む）か放送時期の区切りが複数分かるもの
export const hasSubstance = (f: ProgramFacts) =>
  f.runs.some((r) => r.period) &&
  f.stations.length > 0 &&
  (f.hosts.length + f.cast.length >= 2 || f.runs.length >= 2)

// 出演者ごとの注記に書かれた放送局。長い名前を先に照合する（「BS-TBS」を「TBS」にしない）
const STATION_NAMES = [
  "BS-TBS",
  "BSフジ",
  "BS日テレ",
  "BS朝日",
  "BSテレ東",
  "NHK BS",
  "NHK Eテレ",
  "NHK総合",
  "NHK",
  "日本テレビ",
  "TBS",
  "フジテレビ",
  "テレビ朝日",
  "テレビ東京",
  "関西テレビ",
  "毎日放送",
  "朝日放送",
  "読売テレビ",
  "中京テレビ",
  "東海テレビ",
  "CBCテレビ",
  "メ〜テレ",
  "ABEMA",
  "AbemaTV",
]

// 番組の説明文。番組記事の事実項目（局・放送期間・司会者）があればそれを使い、
// 無ければ出演者側の記載（局・時期・出演状況）から組み立てる
export const programDescription = (
  title: string,
  cast: { label: string; otherName: string; period?: string }[],
  facts: ProgramFacts | null = null
) => {
  const notes = cast.flatMap((c) => (c.period ? [c.period] : []))
  const station = Map.groupBy(
    notes.flatMap((n) => STATION_NAMES.find((s) => n.includes(s)) ?? []),
    (s) => s
  )
    .entries()
    .toArray()
    .toSorted((a, b) => b[1].length - a[1].length)[0]?.[0]
  const years = notes
    .flatMap((n) => [...n.matchAll(/(?:19|20)\d{2}(?=年)/g)])
    .map(Number)
  const from = Math.min(...years)
  const to = Math.max(...years)
  const current = cast.filter((c) => c.label === "出演中")
  const pool = current.length ? current : cast
  const main = pool.slice(0, 3).map((c) => c.otherName)
  const period = facts && factPeriod(facts)
  // 期間が分かれば、放送中かどうかは出演者側の記載でなく番組側の期間で決める
  const onAir = period ? isOngoing(period) : current.length > 0
  const where = facts?.stations[0] ?? station
  const genre = facts?.genres.find((g) => /番組$/.test(g)) ?? "テレビ番組"
  return [
    `${title}は${where ? `${facts?.stations[0] ? "" : "主に"}${where}で放送${onAir ? "されている" : "された"}` : ""}${genre}。`,
    period && `放送期間は${period.replace(/\s*[-–〜～]\s*$/, "から")}。`,
    !!facts?.hosts.length &&
      `司会は${facts.hosts.slice(0, 3).join("、")}${facts.hosts.length > 3 ? "など" : ""}。`,
    `登録している芸人・コンビのうち${cast.length}組の出演がWikipediaに記載されている${current.length ? `（うち現在も出演中は${current.length}組）` : ""}。`,
    years.length > 0 &&
      `記載のある出演時期は${from === to ? `${from}年` : `${from}年〜${to}年`}。`,
    main.length > 0 &&
      `${current.length ? "現在の主な出演者" : "主な出演者"}は${main.join("・")}${pool.length > main.length ? "など" : ""}。`,
  ]
    .filter(Boolean)
    .join("")
}
