// 「アメトーーク！」の放送回。scripts/collect-ametalk.ts が集めたデータの型と解析
export type AmetalkTheme = {
  name: string
  // このテーマの出演者と確かめられた人・組の名前（司会を除く）
  cast: string[]
}
export type AmetalkEpisode = {
  url: string
  title: string
  // 放送日 YYYY-MM-DD
  date: string
  themes: AmetalkTheme[]
}
export type AmetalkDump = { fetched_at: string; episodes: AmetalkEpisode[] }

const HOSTS = ["雨上がり決死隊", "蛍原徹", "宮迫博之"]

export const plainText = (html: string) =>
  html
    .replace(/<[^>]*>/g, "")
    .replace(/&quot;|&#34;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim()

// 題名の「…」の中を、＆ や ／ で分けたテーマの名前
export const themesOf = (title: string) =>
  [...title.matchAll(/「([^」]+)」/g)]
    .flatMap((m) => m[1].split(/[＆&](?=.*芸人)|／(?!\d)/))
    .map((s) => s.trim())
    .filter(Boolean)

// 放送内容の一覧ページから、回ごとの事実だけを取り出す
export const parsePlots = (html: string): AmetalkEpisode[] =>
  html
    .split(/<div class="?programdetail__item"?>/)
    .slice(1)
    .flatMap((block) => {
      const path = block.match(/href="?(\/program\/\d+\/\d+\/)/)?.[1]
      const title = block.match(/detail__ttl"?>([\s\S]*?)<div/)?.[1]
      const d = block.match(/(\d{4})年(\d{1,2})月(\d{1,2})日/)
      if (!path || !title || !d) return []
      const cast = [
        ...block.matchAll(/talentlist__item"?>\s*<a[^>]*>([^<]+)<\/a>/g),
      ]
        .map((m) => plainText(m[1]))
        .filter((n) => !HOSTS.includes(n))
      const plot = plainText(
        block.match(/item-text"?>([\s\S]*?)(?:<ul|<\/p>|<\/div>)/)?.[1] ?? ""
      )
      const names = themesOf(plainText(title))
      const starts = names.map((n) => plot.indexOf(`「${n}`))
      return [
        {
          url: `https://thetv.jp${path}`,
          title: plainText(title),
          date: `${d[1]}-${d[2].padStart(2, "0")}-${d[3].padStart(2, "0")}`,
          themes: names.map((name, i) => {
            if (names.length === 1) return { name, cast }
            // 複数のテーマの回は出演者欄が共通なので、そのテーマの説明に名前が出る人だけ
            if (starts[i] < 0) return { name, cast: [] }
            const end = Math.min(
              ...starts.filter((s) => s > starts[i]),
              plot.length
            )
            const part = plot.slice(starts[i], end)
            return { name, cast: cast.filter((c) => part.includes(c)) }
          }),
        },
      ]
    })
