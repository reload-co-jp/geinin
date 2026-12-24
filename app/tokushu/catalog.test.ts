import { existsSync, readdirSync } from "node:fs"
import { expect, test } from "vitest"
import { articles } from "./[slug]/model"
import { catalog } from "./catalog"

test("公開している特集記事がすべて一覧に載り、重複しない", () => {
  const pages = readdirSync("app/tokushu", { withFileTypes: true })
    .filter(
      (d) =>
        d.isDirectory() &&
        d.name !== "[slug]" &&
        existsSync(`app/tokushu/${d.name}/page.tsx`)
    )
    .map((d) => `/tokushu/${d.name}/`)
  const hrefs = catalog.map((c) => c.href)
  expect(hrefs.toSorted()).toEqual(
    [...pages, ...articles.map((a) => a.href)].toSorted()
  )
})

test("紹介文があり、写真は不祥事の記事だけ使わない", () => {
  for (const c of catalog) {
    expect(c.title, c.href).toBeTruthy()
    expect(c.summary, c.href).toBeTruthy()
    expect(c.photos.length > 0, c.href).toBe(c.href !== "/tokushu/fushoji/")
  }
})
