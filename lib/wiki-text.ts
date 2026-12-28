import { parseInfobox } from "@/lib/wiki-profiles"

// リンク・強調・改行タグを外し、書かれた文字だけにする
const plain = (s: string) =>
  s
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, "$1")
    .replace(/\{\{[^{}]*\}\}/g, "")
    .replace(/'''?/g, "")
    .trim()

// 記事冒頭の Infobox の項目と、「'''名前'''（読み）は、〜。」の定義文の「は、」より後
export const nameParts = (content: string) => {
  const fields = new Map(
    [...parseInfobox(content)].map(([k, v]) => [k, plain(v)])
  )
  const body = content
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<ref[^>]*\/>/g, "")
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/g, "")
  const sentence = body.match(/^'''[\s\S]*?。/m)?.[0] ?? ""
  const text = plain(sentence)
  return { fields, lead: text.slice(text.search(/は[、,]?/) + 1) }
}
