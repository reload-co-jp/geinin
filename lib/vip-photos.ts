// 日本タレント名鑑（https://www.vip-times.co.jp/）のタレント検索の結果の読み取りと、登録データとの照合
export type VipTalent = {
  // M/W は個人、G はグループ（例: M05-0161）
  id: string
  name: string
  birth: string | null
  genre: string
  photo: string
}

const BASE = "https://www.vip-times.co.jp"
export const vipPage = (id: string) => `${BASE}/?talent_id=${id}`
export const vipKey = (s: string) =>
  s
    .normalize("NFKC")
    .replace(/[\s・]/g, "")
    .toLowerCase()
const decode = (s: string) =>
  s
    .replace(/<[^>]*>/g, "")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .trim()

export const parseVipList = (html: string): VipTalent[] =>
  html
    .split("<article>")
    .slice(1)
    .flatMap((block) => {
      const id = block.match(/talent_id=([A-Z]\d+-\d+)/)?.[1]
      const photo = block.match(
        /data-src="(https:\/\/www\.vip-times\.co\.jp\/wp\/wp-content\/_talent\/[^"]+)"/
      )?.[1]
      const name = block.match(/<h3>([\s\S]*?)<span>/)?.[1]
      const text = block.match(
        /<p class="talentComponent__txt">([\s\S]*?)<a /
      )?.[1]
      if (!id || !photo || !name || text === undefined) return []
      const b = text.match(/^\s*(\d{4})年(\d{1,2})月(\d{1,2})日/)
      return [
        {
          id,
          name: decode(name),
          birth: b
            ? `${b[1]}-${b[2].padStart(2, "0")}-${b[3].padStart(2, "0")}`
            : null,
          genre: decode(text.replace(/^[^<]*/, "")),
          photo,
        },
      ]
    })

// 結果の最後のページ番号
export const lastVipPage = (html: string) =>
  Math.max(1, ...[...html.matchAll(/paged=(\d+)/g)].map((m) => Number(m[1])))

const COMEDY = /お笑い|落語|漫才|漫談|コメディアン|コント|ものまね|演芸|喜劇/

export type VipTarget = { id: string; name: string; birth: string | null }
// 同名の別人を拾わないよう、次のどちらかのときだけ同じ人とみなす
// - 名前と生年月日が一致する
// - どちらかの生年月日が分からず、名鑑のジャンルがお笑い・演芸で、名前が登録側・名鑑側とも1件だけ
// everyone は写真のあるものも含む登録データ全体（同名の有無を調べるため）
export const matchVip = (
  targets: VipTarget[],
  everyone: { id: string; name: string }[],
  talents: VipTalent[]
) => {
  const kind = (id: string) => (/^[gG]/.test(id) ? "g" : "p")
  const byName = Map.groupBy(talents, (t) => kind(t.id) + vipKey(t.name))
  const registered = Map.groupBy(
    everyone,
    (e) => e.id.slice(0, 1) + vipKey(e.name)
  )
  return targets.flatMap((t) => {
    const k = kind(t.id) + vipKey(t.name)
    const same = byName.get(k) ?? []
    const full = t.birth?.length === 10 ? t.birth : null
    const byBirth = same.filter((v) => full && v.birth === full)
    if (byBirth.length === 1) return [{ target: t, talent: byBirth[0] }]
    if (same.length !== 1 || registered.get(k)?.length !== 1) return []
    const [v] = same
    // 年だけ・年月だけ分かるときも、食い違えば別人
    if (t.birth && v.birth && (full || !v.birth.startsWith(t.birth))) return []
    return COMEDY.test(v.genre) ? [{ target: t, talent: v }] : []
  })
}
