import NextLink from "next/link"
import { ComponentProps, FC } from "react"

// 静的書き出しでは事前読み込み用の RSC ファイル（__next.*.txt）を配信しないため、
// 既定で事前読み込みを止める。遷移時は index.txt を取得してクライアント遷移する
const Link: FC<ComponentProps<typeof NextLink>> = ({
  prefetch = false,
  ...props
}) => <NextLink prefetch={prefetch} {...props} />

export default Link
