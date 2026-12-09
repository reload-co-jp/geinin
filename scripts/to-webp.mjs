// 画像を元の縦横比のまま、長い辺が maxDim 以下になるよう縮小して WebP に変換する（cwebp を使う）。
// 拡大はしない。表示側は object-fit: contain で正方形の枠に収めるので、正方形にそろえる必要はない。
import { readFileSync } from "node:fs"
import { execFile } from "node:child_process"
import { promisify } from "node:util"

const execFileAsync = promisify(execFile)

// JPEG / PNG / GIF / WebP のヘッダから幅と高さを読む。読めなければ null
export const imageSize = (buf) => {
  // PNG
  if (buf.length > 24 && buf.readUInt32BE(0) === 0x89504e47)
    return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) }
  // GIF
  if (buf.length > 10 && buf.toString("ascii", 0, 3) === "GIF")
    return { width: buf.readUInt16LE(6), height: buf.readUInt16LE(8) }
  // WebP
  if (
    buf.length > 30 &&
    buf.toString("ascii", 0, 4) === "RIFF" &&
    buf.toString("ascii", 8, 12) === "WEBP"
  ) {
    const chunk = buf.toString("ascii", 12, 16)
    if (chunk === "VP8X")
      return {
        width: 1 + buf.readUIntLE(24, 3),
        height: 1 + buf.readUIntLE(27, 3),
      }
    if (chunk === "VP8 ")
      return {
        width: buf.readUInt16LE(26) & 0x3fff,
        height: buf.readUInt16LE(28) & 0x3fff,
      }
    if (chunk === "VP8L") {
      const b = buf.readUInt32LE(21)
      return { width: 1 + (b & 0x3fff), height: 1 + ((b >> 14) & 0x3fff) }
    }
    return null
  }
  // JPEG: SOF マーカーを探す
  if (buf.length > 4 && buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2
    while (i + 9 < buf.length) {
      if (buf[i] !== 0xff) {
        i++
        continue
      }
      const marker = buf[i + 1]
      if (
        marker === 0xd8 ||
        marker === 0x01 ||
        (marker >= 0xd0 && marker <= 0xd7)
      ) {
        i += 2
        continue
      }
      const len = buf.readUInt16BE(i + 2)
      if (
        marker >= 0xc0 &&
        marker <= 0xcf &&
        ![0xc4, 0xc8, 0xcc].includes(marker)
      )
        return {
          height: buf.readUInt16BE(i + 5),
          width: buf.readUInt16BE(i + 7),
        }
      i += 2 + len
    }
  }
  return null
}

// cwebp の -resize 引数。0 は「縦横比を保って自動」
const resizeArgs = (size, maxDim) => {
  if (!size) return ["-resize", String(maxDim), "0"]
  if (size.width <= maxDim && size.height <= maxDim) return []
  return size.width >= size.height
    ? ["-resize", String(maxDim), "0"]
    : ["-resize", "0", String(maxDim)]
}

export const toWebp = async (
  srcPath,
  outPath,
  { maxDim = 400, quality = 80 } = {}
) => {
  const size = imageSize(readFileSync(srcPath))
  await execFileAsync(
    "cwebp",
    [
      "-quiet",
      "-q",
      String(quality),
      ...resizeArgs(size, maxDim),
      srcPath,
      "-o",
      outPath,
    ],
    { timeout: 30000 }
  )
}
