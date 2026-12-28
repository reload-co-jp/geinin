// 芸の種類のタグの補い。手入力。出典の記事で確かめたものだけを入れる
import { smallRaces, WINNER_IDS } from "@/data/small-races"
import type { ManualGei } from "@/lib/gei"
import type { GeiSlug } from "@/lib/gei-tags"

// 根拠を自動で拾えない芸人・組。キーはノードID
export const manualGei: Record<string, ManualGei[]> = {}

// 自動で付くが、実際の芸とは違うもの
export const excludedGei: Record<string, GeiSlug[]> = {}

// 演じる芸が決まっている小さな賞レース（data/small-races.ts の id）。優勝者に付ける
const SMALL_RACES: Record<string, GeiSlug> = {
  komakasugi: "monomane",
  kaeuta: "utaneta",
  utaneta: "utaneta",
  mandan: "mandan",
  "dynamite-kansai": "ogiri",
  "r-1-classic": "pin",
  "be-1": "pin",
  "one-chance": "manzai",
  "manzai-shinjin": "manzai",
}
export const smallRaceGei: (ManualGei & { id: string })[] = smallRaces.flatMap(
  (r) =>
    SMALL_RACES[r.id]
      ? r.editions.flatMap((e) =>
          e.winners.flatMap((w) =>
            WINNER_IDS[w]
              ? [
                  {
                    id: WINNER_IDS[w],
                    tag: SMALL_RACES[r.id],
                    text: `「${r.name}」${e.label} 優勝`,
                    url: r.sources[0][1],
                  },
                ]
              : []
          )
        )
      : []
)
