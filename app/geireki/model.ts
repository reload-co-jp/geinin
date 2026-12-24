// 芸歴別の早見表。デビュー年ごとの一覧（/doki/）と中身が重なるので、
// 芸歴ごとの個別ページは作らず、1ページにまとめて各年の一覧へ案内する
import { years } from "@/app/doki/shared"
import { personById, today } from "@/lib/db"

export const HREF = "/geireki/"
export const thisYear = Number(today.slice(0, 4))

// デビューした年を1年目と数える
export const careerYear = (debut: number, year = thisYear) => year - debut + 1

// 登録上のデビューが古い人には、亡くなったことを登録できていない人が多いので載せない
export const MAX_YEAR = 60
// 60年以内で、亡くなっているが登録に没年のない人（事務所の公式プロフィールは残っている）
const DECEASED = new Set([
  "六代目笑福亭松鶴",
  "笑福亭仁鶴",
  "若井はんじ・けんじ",
])

export const careers = years
  .filter(([y]) => y <= thisYear && careerYear(y) <= MAX_YEAR)
  .map(([debut, ps]) => ({
    debut,
    year: careerYear(debut),
    people: ps.filter(
      (p) =>
        !DECEASED.has(p.label) &&
        !["deceased", "retired"].includes(
          personById.get(p.id.slice(2))?.activity_status ?? ""
        )
    ),
  }))
  .filter((c) => c.people.length > 0)
  .toSorted((a, b) => a.year - b.year)
export const total = careers.reduce((n, c) => n + c.people.length, 0)

export const bands = [
  ...Map.groupBy(careers, (c) => Math.floor((c.year - 1) / 10) * 10 + 1),
].map(([from, rows]) => ({ from, to: from + 9, rows }))
