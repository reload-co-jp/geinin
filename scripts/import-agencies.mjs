// 吉本以外の事務所公式サイトから芸人の名前・読み・メンバー構成のみを取得し data/agencies.json に保存する。
// 経歴文・出演作などの文章は転載しない。事務所ごとに1秒1リクエスト。途中終了しても再実行で続きから取得する。
//   node scripts/import-agencies.mjs              未取得分を取得
//   node scripts/import-agencies.mjs --all        全件を取り直す
//   node scripts/import-agencies.mjs ohtapro titan 指定した事務所のみ
import { existsSync, readFileSync, writeFileSync } from "node:fs"

const OUT = new URL("../data/agencies.json", import.meta.url)
const WAIT_MS = 1000
// 事務所公式に載っているが芸人ではない人。取り込まず、取り込み済みなら外す
const readExcluded = () =>
  new Set(
    JSON.parse(
      readFileSync(
        new URL("../data/not-comedians.json", import.meta.url),
        "utf8"
      )
    ).map((t) => t.url)
  )

const decode = (s) =>
  s
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#0?39;/g, "'")
    .replace(/&#0?38;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim()

const all = (html, re) => [...html.matchAll(re)]
const between = (html, from, to) => {
  const i = html.indexOf(from)
  if (i < 0) return ""
  const j = to ? html.indexOf(to, i + from.length) : -1
  return html.slice(i, j < 0 ? undefined : j)
}
// 「井口浩之 （左）」「岡下 浩也(おかしたひろや)」「大島 あきと（オオシマ アキト）」の立ち位置・読みの括弧を外す。読みは平仮名に揃える
const KANA_PAREN = /^(.+?)\s*[（(［[]([ぁ-んァ-ヶー ]+)[）)］\]]$/
const hiragana = (s) =>
  s && s.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))
const member = (name, kana) => {
  name = name.replace(/\s*[（(](?:左|右|中|中央|真ん中|写真[^）)]*)[）)]$/, "")
  const paren = name.match(KANA_PAREN)
  if (paren) {
    name = paren[1]
    kana ||= paren[2]
  }
  return { name, kana: hiragana(kana) || null }
}
const names = (html, re) =>
  all(html, re).map((m) => member(decode(m[1]), m[2] ? decode(m[2]) : null))

// 立ち位置の印を含む行をメンバー名とみなす。プロフィール項目（「生年月日：」など）を含む行は除く
const positioned = (html, mark) =>
  html
    .split(/<br\s*\/?>|<\/p>|<\/div>/)
    .map(decode)
    .filter((l) => mark.test(l) && !/[:：]/.test(l) && l.length <= 40)
    .map((l) => {
      const name = l.replace(new RegExp(mark.source, "g"), "").trim()
      const m = name.match(/^(.*[^ぁ-んー ])\s+([ぁ-んー ]+)$/)
      return m ? member(m[1], m[2]) : member(name, null)
    })
    .filter((m) => m.name)

// list: 一覧ページの URL, links: 一覧 HTML → [{ url, name, kana }], members: 詳細 HTML → [{ name, kana }]
export const AGENCIES = {
  shochiku: {
    list: ["https://www.shochikugeino.co.jp/talents/03/"],
    // 一覧ページには他ジャンルも含まれるため、お笑い・バラエティ (03) の項目だけ拾う
    links: (html) =>
      all(
        html,
        /<li class="([^"]*)"[^>]*>\s*<a href="(https:\/\/www\.shochikugeino\.co\.jp\/talents\/[\w-]+\/)">[\s\S]*?<p class="name">([^<]+)<\/p>/g
      )
        .filter((m) => /-03\b/.test(m[1]))
        .map((m) => ({ url: m[2], name: decode(m[3]), kana: null })),
    // 個人ページも名前欄が1つあるため、2つ以上のときだけメンバーとみなす
    members: (html) => {
      const m = names(
        html,
        /talent-single-name">([^<]+)<\/strong>\s*<strong class="talent-yomigana">([^<【]*)/g
      )
      return m.length > 1 ? m : []
    },
  },
  watanabe: {
    list: ["https://www.watanabepro.co.jp/artist/500/"],
    links: (html) =>
      all(
        html,
        /href="(\/mypage\/\d+\/)"[\s\S]*?card-s-simple-item__title">([^<]+)</g
      ).map((m) => ({
        url: `https://www.watanabepro.co.jp${m[1]}`,
        name: decode(m[2]),
        kana: null,
      })),
    // 個人ページの同じ欄には所属グループが載るため、2つ以上のときだけメンバーとみなす
    members: (html) => {
      const m = names(
        between(html, '<ul class="mypage-group">', "</ul>"),
        /<span>([^<]+)<\/span>/g
      )
      return m.length > 1 ? m : []
    },
  },
  ohtapro: {
    list: ["https://www.ohtapro.co.jp/talent/"],
    links: (html) =>
      all(
        html,
        /<a href="([\w-]+\.html)">[\s\S]*?<ruby[^>]*>([\s\S]*?)<\/ruby>/g
      ).map((m) => {
        // 姓と名でふりがなが分かれている（<rb>土田</rb><rt>つちだ</rt><rb>晃之</rb>…）
        const part = (tag) =>
          all(m[2], new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, "g")).map(
            (x) => decode(x[1])
          )
        return {
          url: `https://www.ohtapro.co.jp/talent/${m[1]}`,
          name: part("rb").join(""),
          kana: part("rt").filter(Boolean).join(" ") || null,
        }
      }),
    members: (html) =>
      names(
        html,
        // 「きいた」のような仮名だけの名前には <ruby> が付かない
        /<p class="member">\s*(?:<ruby>\s*<rb>)?([^<\s][^<]*)(?:<\/rb>\s*<rt>([^<]*)<\/rt>)?/g
      ),
  },
  jinrikisha: {
    list: ["https://www.p-jinriki.com/talent/"],
    links: (html) =>
      all(
        html,
        /<a href="(https:\/\/www\.p-jinriki\.com\/talent\/[\w-]+\/)">[\s\S]*?<h2>([^<]+)<\/h2>/g
      ).map((m) => ({ url: m[1], name: decode(m[2]), kana: null })),
    members: (html) =>
      // 「【左】鈴木 拓（すずきたく）」「飯塚 悟志（いいづかさとし） 【中】」
      positioned(
        between(html, '<div class="prof_desc">', "talent_prof END"),
        /【(?:左|中|右)】/
      ),
  },
  sma: {
    list: ["https://sma-owarai.com/s/beachv/?ima=4507"],
    links: (html) =>
      all(
        html,
        /href="(\/s\/beachv\/artist\/\w+)\?ima=\d+"[\s\S]*?<p>([^<]+)<\/p>/g
      ).map((m) => ({
        url: `https://sma-owarai.com${m[1]}`,
        name: decode(m[2]),
        kana: null,
      })),
    members: (html) =>
      names(html, /<p class="acto_name">(?:[^：<]*：)?([^<]+)<\/p>/g),
  },
  grape: {
    list: ["https://grapecom.jp/talent_writer/"],
    // TALENT 欄の各項目は「コンビ」「俳優」などの種別と名前を持つ。芸人の種別だけ拾う
    links: (html) =>
      all(
        between(html, ">TALENT<", ">WRITER<"),
        /href="(https:\/\/grapecom\.jp\/talent_writer\/[\w-]+\/)"[^>]*>([\s\S]*?)<\/a>/g
      )
        .map((m) => [
          m[1],
          m[2]
            .split(/<[^>]+>/)
            .map(decode)
            .filter(Boolean),
        ])
        .filter(([, [kind]]) => /コンビ|トリオ|ピン|芸人|ユニット/.test(kind))
        .map(([url, [, name]]) => ({ url, name, kana: null })),
    members: (html) =>
      names(
        between(html, '<table class="profile-table pc">', "</thead>"),
        /<th>([^<]+)<span>/g
      ),
  },
  titan: {
    list: ["https://www.titan-net.co.jp/talent/"],
    // 文化人・作家の欄より前がタレント。一覧は画像のみのため名前は詳細ページの title から取る
    links: (html) =>
      all(
        between(html, ">タレント<", ">文化人<"),
        /href="(https:\/\/www\.titan-net\.co\.jp\/talent\/[\w-]+\/)"/g
      ).map((m) => ({ url: m[1], name: null, kana: null })),
    name: (html) => decode(html.match(/<title>([^<|]+)/)?.[1] ?? "") || null,
    members: (html) =>
      names(html, /<strong>([^<]+)<\/strong><\/p>\s*<p>生年月日/g),
  },
  maseki: {
    list: ["https://www.maseki.co.jp/talent/"],
    links: (html) =>
      all(
        between(html, 'id="A_gid1"', '<div id="A_gid'),
        /data-url="(\/talent\/detail\?talent_id=\d+)"[\s\S]*?talent_list_name">([^<]+)</g
      ).map((m) => ({
        url: `https://www.maseki.co.jp${m[1]}`,
        name: decode(m[2]),
        kana: null,
      })),
    // 名前欄は SNS 欄と同じ見出しを使うため、見出し語を除く
    members: (html) =>
      names(
        html,
        /<div class="head_bar">([^<]+)<\/div><div class="sns_icon">/g
      ).filter((m) => !/^(SNS|YouTube|動画配信チャンネル)$/.test(m.name)),
  },
  asai: {
    list: ["https://asaikikaku.co.jp/talent/category/comedian"],
    links: (html) =>
      all(
        html,
        /href="(https?:\/\/asaikikaku\.co\.jp\/talent\/profile\/[\w-]+)"[^>]*>([\s\S]*?)<\/a>/g
      ).map((m) => ({
        url: m[1].replace(/^http:/, "https:"),
        name: decode(m[2]).replace(/\s*\[[^\]]*\]$/, ""),
        kana: null,
      })),
    members: (html) =>
      positioned(
        between(html, '<div class="talent_txt">', "</div>"),
        /【(?:左|中|右)】/
      ),
  },
  prime: {
    list: ["https://www.primecorp.co.jp/talent/?category=comedian"],
    links: (html) =>
      all(
        between(html, '<ul class="talentList">', "</ul>"),
        /<a href="([^"]+)">[\s\S]*?<h2>([^<]+)<\/h2>/g
      ).map((m) => {
        const { name, kana } = member(decode(m[2]), null)
        return { url: m[1], name, kana }
      }),
    // 「長門石倭（右）」の後に「（ながといし やまと）」と読みが続く。見出しは他の欄にも使われるため立ち位置付きだけ拾う
    members: (html) =>
      names(
        html,
        /<h3>([^<]+（(?:左|中|右)）)<\/h3>\s*<p class="texts">\s*(?:（([ぁ-んー ]+)）)?/g
      ),
  },
  sunmusic: {
    // 一覧はカテゴリ「お笑い」(profile:04) で絞り込む
    list: ["https://www.sunmusic-gp.co.jp/search/profile:04/"],
    links: (html) =>
      all(
        html,
        /<a href="(\/talent\/[\w-]+\/)"[^>]*>[\s\S]*?item-info-name">([^<]+)</g
      ).map((m) => ({
        url: `https://www.sunmusic-gp.co.jp${m[1]}`,
        name: decode(m[2]),
        kana: null,
      })),
    kana: (html) =>
      hiragana(
        decode(
          html.match(
            /jumbotron-title-main">[^<]*<\/span>\s*<small>([^<]*)<\/small>/
          )?.[1] ?? ""
        )
      ) || null,
    // 「リッキー <small>りっきー（写真左）</small>」。個人ページも名前欄が1つあるため、2つ以上のときだけメンバーとみなす
    members: (html) => {
      const m = all(
        html,
        /<th>\s*名前\s*<\/th>\s*<td>\s*([^<]+?)\s*<small>([^<]*)<\/small>/g
      ).map((m) =>
        member(decode(m[1]), decode(m[2]).replace(/[（(][^）)]*[）)]/g, ""))
      )
      return m.length > 1 ? m : []
    },
  },
  "horipro-com": {
    list: ["https://com.horipro.co.jp/talent/"],
    // 業務提携のタレント（文化人なども含む）は所属ではないため除く
    links: (html) =>
      all(
        html,
        /talent_name">([^<]+)<\/div>\s*<a href="(https:\/\/com\.horipro\.co\.jp\/talent_info\/[^"]+\/)"/g
      )
        .map((m) => ({ url: m[2], name: decode(m[1]), kana: null }))
        .filter((t) => !t.name.includes("業務提携")),
    // PC 用の表に全員が横並びで載る（SP 用の表は同じ内容の繰り返し）
    members: (html) => {
      const m = names(
        between(html, '<div class="talent_box pconly">', "</table>"),
        /<span class="name">([^<]+)<\/span>\s*<span class="kana">([^<※]*)/g
      )
      return m.length > 1 ? m : []
    },
  },
  kdash: {
    list: ["https://www.kdashstage.jp/talent/"],
    // バラエティ欄だけ拾う（女性タレント・アーティスト・文化人の欄は除く）
    links: (html) =>
      all(
        between(html, 'id="cat-variety"', '<section class="kd-section'),
        /<a href="(https:\/\/www\.kdashstage\.jp\/talent\/[\w-]+\/)">[\s\S]*?kd-profile__name">\s*([^<]+?)\s*<small/g
      ).map((m) => ({ url: m[1], name: decode(m[2]), kana: null })),
    // 「名前：春日 俊彰(としあき) ※ダディガ」。読みは本名欄が芸名と同じときだけ使う
    members: (html) => {
      const m = html
        .split('<div class="kd-member">')
        .slice(1)
        .map((b) => {
          const name = decode(
            b.match(/kd-member__name">([\s\S]*?)<\/p>/)?.[1] ?? ""
          )
            .replace(/^名前[:：]\s*/, "")
            .replace(/\s*※.*$/, "")
            .replace(/\s*[（(][^）)]*[）)]$/, "")
          const real = b.match(
            /<dt>本名<\/dt>\s*<dd>([^<（(]+)[（(]([ぁ-んー ]+)[）)]/
          )
          const kana =
            real &&
            decode(real[1]).replace(/\s/g, "") === name.replace(/\s/g, "")
              ? real[2].trim()
              : null
          return { name, kana }
        })
        .filter((m) => m.name)
      return m.length > 1 ? m : []
    },
  },
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const get = async (url) => {
  for (let i = 0; ; i++) {
    try {
      const res = await fetch(url, {
        headers: {
          "User-Agent": "geinin-db importer (fact extraction, 1 req/s)",
        },
        signal: AbortSignal.timeout(30000),
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      return await res.text()
    } catch (e) {
      if (i >= 2) throw e
      await sleep(5000)
    }
  }
}

// 芸人の id はメンバーの並び順から決まるので、前回の並びを保って新しい人を後ろに足す。
// 公式のメンバー欄から外れた人は left を付けて残す
export const mergeMembers = (old, next) => {
  if (!next || !old?.length) return next ?? old ?? null
  // 個人ページの書き換えなどでメンバー欄が読めなくなっただけの場合は前回の値を使う
  if (!next.length) return old
  const key = (s) => s.normalize("NFKC").replace(/[\s・]/g, "")
  const rest = new Map(next.map((m) => [key(m.name), m]))
  const kept = old.map((m) => {
    const now = rest.get(key(m.name))
    rest.delete(key(m.name))
    if (!now) return { ...m, left: m.left ?? true }
    const stay = { ...m, name: now.name, kana: now.kana ?? m.kana }
    delete stay.left
    return stay
  })
  return [...kept, ...rest.values()]
}

const crawl = async (agency, conf, data, excluded, refetch, save) => {
  const found = new Map()
  for (const url of conf.list) {
    for (const t of conf.links(await get(url)))
      if (!found.has(t.url) && !excluded.has(t.url)) found.set(t.url, t)
    await sleep(WAIT_MS)
  }
  console.log(`${agency}: 一覧 ${found.size}件`)
  let n = 0
  for (const t of found.values()) {
    if (!refetch && data.get(t.url)?.members) continue
    let members = null
    let name = t.name
    let kana = t.kana
    try {
      const html = await get(t.url)
      members = conf.members(html)
      name = conf.name?.(html) ?? name
      kana = t.kana ?? conf.kana?.(html) ?? null
    } catch (e) {
      console.warn(`${t.url} ${e.message}`)
    }
    // members: null は詳細未取得。統合時は既存レコードへの所属付与だけに使う
    // 取り直しでは写真など他のスクリプトが足した項目を残し、取れなかった項目は前回の値を使う
    const old = data.get(t.url)
    if (name)
      data.set(t.url, {
        ...old,
        agency,
        url: t.url,
        name,
        kana: kana ?? old?.kana ?? null,
        members: mergeMembers(old?.members, members),
      })
    if (++n % 50 === 0) save()
    await sleep(WAIT_MS)
  }
}

const main = async () => {
  const args = process.argv.slice(2)
  const refetch = args.includes("--all")
  const targets = args.filter((a) => !a.startsWith("--"))
  const excluded = readExcluded()
  const data = new Map(
    existsSync(OUT)
      ? JSON.parse(readFileSync(OUT, "utf8"))
          .talents.filter((t) => !excluded.has(t.url))
          .map((t) => [t.url, t])
      : []
  )
  const save = () =>
    writeFileSync(
      OUT,
      JSON.stringify({
        fetched_at: new Date().toLocaleDateString("sv-SE", {
          timeZone: "Asia/Tokyo",
        }),
        talents: [...data.values()].sort(
          (a, b) =>
            a.agency.localeCompare(b.agency) || a.url.localeCompare(b.url)
        ),
      })
    )
  // 事務所ごとに別ホストなので並行に回す
  await Promise.all(
    Object.entries(AGENCIES)
      .filter(([a]) => !targets.length || targets.includes(a))
      .map(([a, conf]) =>
        crawl(a, conf, data, excluded, refetch, save).catch((e) =>
          console.warn(`${a}: ${e.message}`)
        )
      )
  )
  save()
  console.log(`保存 ${data.size}件`)
}

if (import.meta.url === `file://${process.argv[1]}`) await main()
