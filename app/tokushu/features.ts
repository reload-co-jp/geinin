// 調査記事の一覧。項目と出典の検査に使う。記事の紹介には catalog.ts を使う
import { feature as business } from "./business/data"
import { feature as fushoji } from "./fushoji/data"
import { feature as kaimei } from "./kaimei/data"
import { feature as raceUnits } from "./race-units/data"
import { talents } from "./talents/data"
import { feature as units } from "./units/data"
import { feature as youtube } from "./youtube/data"

export const features = [
  raceUnits,
  units,
  kaimei,
  youtube,
  business,
  fushoji,
  ...talents,
]
