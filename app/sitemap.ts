import type { MetadataRoute } from "next"
import { OTHER, ROWS } from "@/app/list/shared"
import { races } from "@/app/races/shared"
import { prelimYears, stagesOf } from "@/app/m1/shared"
import { STAGE_SLUGS } from "@/lib/m1"
import { years } from "@/app/doki/shared"
import { ageStats, ageSummaryHref, years as ageYears } from "@/app/age/shared"
import { bloodHref, HREF as BLOOD_HREF, types } from "@/app/blood/model"
import { dayHref, days } from "@/app/birthday/shared"
import { topicHref, topics } from "@/app/shumi/model"
import { geiExtraPages, geiPages } from "@/app/gei/model"
import { GEI_HREF, geiHref } from "@/lib/gei-tags"
import { ageExtraPages } from "@/app/age/[year]/view"
import { fromStats, fromSummaryHref, prefectures } from "@/app/from/shared"
import { fromExtraPages } from "@/app/from/[pref]/view"
import { HREF as GEIREKI_HREF } from "@/app/geireki/model"
import { indexedTerms } from "@/app/nsc/shared"
import { catalog } from "@/app/tokushu/catalog"
import { shopHref, shops } from "@/app/tokushu/business/shops"
import { unitHref, units } from "@/app/tokushu/units/list"
import { kindHref, KINDS } from "@/app/tokushu/small-races/model"
import { HREF as LATEST_HREF } from "@/app/programs/latest/model"
import { rankings } from "@/app/ranking/shared"
import { HREF as YOUTUBE_HREF } from "@/app/ranking/youtube/model"
import { HREF as TRIO_HREF } from "@/app/trio/model"
import {
  agencyIndexable,
  db,
  isThin,
  programIds,
  raceIds,
  venues,
} from "@/lib/db"
import { nodeHref } from "@/lib/graph"
import { TOKUSHU_HREF } from "@/lib/nav"
import { pageHref } from "@/lib/paging"
import { listExtraPages } from "@/app/list/[row]/view"
import { dokiExtraPages } from "@/app/doki/[year]/view"
import { termExtraPages } from "@/app/nsc/[school]/[term]/view"
import { agencyExtraPages } from "@/app/agencies/[id]/view"

export const dynamic = "force-static"

const base = "https://geinin.reload.co.jp"

const sitemap = (): MetadataRoute.Sitemap =>
  [
    "/",
    "/graph/",
    "/list/",
    "/doki/",
    "/search/",
    ...[...ROWS, OTHER].map((r) => `/list/${r.slug}/`),
    // 一覧の2ページ目以降
    ...listExtraPages().map(({ row, n }) => pageHref(`/list/${row}/`, n)),
    // noindex のページはサイトマップに載せない
    ...db.people
      .filter((p) => !isThin(`p:${p.id}`))
      .map((p) => `/people/${p.id}/`),
    ...db.groups
      .filter((g) => !isThin(`g:${g.id}`))
      .map((g) => `/groups/${g.id}/`),
    "/races/",
    "/races/small/",
    "/ranking/",
    ...rankings.map((r) => `/ranking/${r.slug}/`),
    YOUTUBE_HREF,
    TRIO_HREF,
    "/shitei/",
    ...races.map((r) => `/races/${r.slug}/`),
    ...raceIds.map(nodeHref),
    ...years.map(([y]) => `/doki/${y}/`),
    ...dokiExtraPages().map(({ year, n }) => pageHref(`/doki/${year}/`, n)),
    GEIREKI_HREF,
    "/age/",
    ...ageYears.map(([y]) => `/age/${y}/`),
    ...ageExtraPages().map(({ year, n }) => pageHref(`/age/${year}/`, n)),
    // 決勝進出者のいないまとめページは noindex なので載せない
    ...ageYears
      .filter(([y, ps]) => ageStats(y, ps).finalists > 0)
      .map(([y]) => ageSummaryHref(y)),
    "/birthday/",
    ...days.map((d) => dayHref(d.day)),
    "/shumi/",
    ...topics.map((t) => topicHref(t.slug)),
    GEI_HREF,
    ...geiPages.map((t) => geiHref(t.slug)),
    ...geiExtraPages().map(({ slug, n }) => pageHref(geiHref(slug), n)),
    BLOOD_HREF,
    ...types.map((t) => bloodHref(t.slug)),
    "/from/",
    ...prefectures.map((p) => `/from/${p.slug}/`),
    ...fromExtraPages().map(({ pref, n }) => pageHref(`/from/${pref}/`, n)),
    ...prefectures
      .filter((p) => fromStats(p).finalists > 0)
      .map((p) => fromSummaryHref(p.slug)),
    "/nsc/",
    ...indexedTerms.map((t) => t.href),
    ...termExtraPages().map(({ school, term, n }) =>
      pageHref(`/nsc/${school}/${term}/`, n)
    ),
    "/programs/",
    LATEST_HREF,
    ...programIds.filter((id) => !isThin(id)).map(nodeHref),
    "/agencies/",
    ...db.agencies
      .filter((a) => agencyIndexable(a.id))
      .map((a) => `/agencies/${a.id}/`),
    ...agencyExtraPages()
      .filter(({ id }) => agencyIndexable(id))
      .map(({ id, n }) => pageHref(`/agencies/${id}/`, n)),
    ...prelimYears.flatMap((y) => [
      `/m1/${y}/`,
      // 日程別のページ（/m1/{年}/{回戦}/{日付}/）は noindex なので載せない
      ...stagesOf(y).map((s) => `/m1/${y}/${STAGE_SLUGS[s]}/`),
    ]),
    TOKUSHU_HREF,
    ...catalog.map((c) => c.href),
    ...units.map(unitHref),
    ...shops.map(shopHref),
    ...KINDS.map((k) => kindHref(k.kind)),
    "/venues/",
    ...venues.map((v) => `/venues/${v.slug}/`),
  ].map((path) => ({ url: base + path }))

export default sitemap
