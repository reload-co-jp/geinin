// 1つの一覧の途中に挟む広告の上限
const MAX_ADS = 4

// 長い一覧を、1つがおよそ size 件になるよう等分する。間に広告を挟むため、
// 分ける数は広告の上限 + 1 まで。端数だけの短いかたまりは作らない
export const adSplit = <T>(items: T[], size: number): T[][] => {
  const parts = Math.min(
    MAX_ADS + 1,
    Math.max(1, Math.round(items.length / size))
  )
  const per = Math.ceil(items.length / parts)
  return Array.from({ length: parts }, (_, i) =>
    items.slice(i * per, (i + 1) * per)
  )
}
