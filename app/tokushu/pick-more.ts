export type MoreItem = { href: string; category: string; title: string }

const SAME = 4
const OTHER = 4

// 並びで自分の次に来る n 件（末尾の次は先頭）。どの記事も同じ数のページから選ばれる
const after = <T>(xs: T[], i: number, n: number) =>
  Array.from(
    { length: Math.min(n, xs.length - 1) },
    (_, k) => xs[(i + 1 + k) % xs.length]
  )

// 同じ分類の記事を先に、続けて全体の並びから。/tokushu/units/lafu/ のような下層は親の記事として扱う
export const pickMore = (items: MoreItem[], path: string): MoreItem[] => {
  const i = items.findIndex((x) => path.startsWith(x.href))
  if (i < 0) return []
  const same = items.filter((x) => x.category === items[i].category)
  const picked = after(same, same.indexOf(items[i]), SAME)
  const rest = after(items, i, items.length).filter((x) => !picked.includes(x))
  return [...picked, ...rest.slice(0, OTHER)]
}
