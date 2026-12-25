import { expect, test } from "vitest"
import { edgeIndex, isThin, programIds } from "@/lib/db"
import { relatedPrograms } from "@/lib/program-links"

const cast = (id: string) =>
  new Set((edgeIndex.get(id) ?? []).map((e) => e.source))

test("関連番組は出演芸人が実際に重なる番組だけで、自分を含めない", () => {
  for (const id of programIds.slice(0, 50)) {
    const mine = cast(id)
    for (const p of relatedPrograms(id)) {
      expect(p.id).not.toBe(id)
      expect(isThin(p.id)).toBe(false)
      expect(mine.intersection(cast(p.id)).size).toBe(p.shared)
      expect(p.shared).toBeGreaterThan(0)
    }
  }
})
