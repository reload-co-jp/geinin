// 調査記事の一覧。トップの入口・サイトマップ・テストで使う
import { feature as business } from "./business/data"
import { feature as fushoji } from "./fushoji/data"
import { feature as idolUnits } from "./idol-units/data"
import { feature as raceUnits } from "./race-units/data"

export const features = [raceUnits, idolUnits, business, fushoji]
