import { db, hasDatabase } from "./db"
import { cacheDel, cacheGet, cacheSet } from "./redis"

// The legal pages a teacher wrote and published on Testkart, under My website.
// A store shows only what its teacher published.

export type PolicyKind = "terms" | "privacy" | "refunds"

const FIXED: { kind: PolicyKind; path: string; title: string }[] = [
  { kind: "terms", path: "/terms", title: "Terms of use" },
  { kind: "privacy", path: "/privacy", title: "Privacy policy" },
  { kind: "refunds", path: "/refunds", title: "Refund policy" },
]

export type StorePage = {
  // terms, privacy, refunds, or the last part of the address of a page the teacher named.
  kind: string
  path: string
  title: string
  content: string
  updatedAt: string
}

const TTL_SECONDS = 300

function key(storeId: number) {
  return `store:pages:${storeId}`
}

// The three fixed pages first, then the teacher's own in the order they were added.
export async function getStorePages(storeId: number): Promise<StorePage[]> {
  if (!storeId || !hasDatabase()) return []
  const cached = await cacheGet<StorePage[]>(key(storeId))
  if (cached) return cached
  try {
    const { rows } = await db().query<{
      kind: string
      title: string | null
      content: string
      updated_at: Date
    }>(
      `select kind, title, content, updated_at from store_policies
       where store_id = $1 and published and length(trim(content)) > 0
       order by created_at`,
      [storeId]
    )
    const saved = (r: (typeof rows)[number]) => ({
      kind: r.kind,
      content: r.content,
      updatedAt: r.updated_at.toISOString(),
    })
    const pages: StorePage[] = [
      ...FIXED.flatMap(({ kind, path, title }) =>
        rows
          .filter((r) => r.kind === kind)
          .map((r) => ({ ...saved(r), path, title }))
      ),
      ...rows
        .filter((r) => !FIXED.some((f) => f.kind === r.kind))
        .map((r) => ({
          ...saved(r),
          path: `/legal/${r.kind}`,
          title: r.title ?? r.kind,
        })),
    ]
    await cacheSet(key(storeId), pages, TTL_SECONDS)
    return pages
  } catch (e) {
    console.error("[policies]", e instanceof Error ? e.message : e)
    return []
  }
}

export async function forgetPages(storeId: number) {
  await cacheDel(key(storeId))
}
