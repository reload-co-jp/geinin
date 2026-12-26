import { expect, test } from "vitest"
import { nodeOfName, nodeOfTvName } from "./node-of-name"

test("名前が1つに決まれば、その芸人・組を返す", () => {
  expect(nodeOfName("サンドウィッチマン")).toBe("g:sandwichman")
  expect(nodeOfName("登録のない名前")).toBeNull()
})

test("同名が M-1 の出場記録だけの登録なら、もう一方の芸人とみなす", () => {
  expect(nodeOfName("せいや")).toBeNull()
  expect(nodeOfTvName("せいや")).toBe("p:seiya")
})
