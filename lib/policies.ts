import { db, hasDatabase } from "./db"
import { cacheDel, cacheGet, cacheSet } from "./redis"

// Each teacher writes and publishes their own store policies, starting from
// the templates in policy-templates/. A store shows only what it published.

export type PolicyKind = "terms" | "privacy" | "refunds"

export const POLICIES: { kind: PolicyKind; path: string; title: string }[] = [
  { kind: "terms", path: "/terms", title: "Terms of use" },
  { kind: "privacy", path: "/privacy", title: "Privacy policy" },
  { kind: "refunds", path: "/refunds", title: "Refund policy" },
]

export type Policy = { content: string; updatedAt: string }

type Policies = Partial<Record<PolicyKind, Policy>>

const TTL_SECONDS = 300

function key(storeId: number) {
  return `store:policies:${storeId}`
}

export async function getStorePolicies(storeId: number): Promise<Policies> {
  if (!storeId || !hasDatabase()) return {}
  const cached = await cacheGet<Policies>(key(storeId))
  if (cached) return cached
  try {
    const { rows } = await db().query<{
      kind: PolicyKind
      content: string
      updated_at: Date
    }>(
      `select kind, content, updated_at from store_policies
       where store_id = $1 and published and length(trim(content)) > 0`,
      [storeId]
    )
    const policies: Policies = {}
    for (const r of rows)
      policies[r.kind] = {
        content: r.content,
        updatedAt: r.updated_at.toISOString(),
      }
    await cacheSet(key(storeId), policies, TTL_SECONDS)
    return policies
  } catch (e) {
    console.error("[policies]", e instanceof Error ? e.message : e)
    return {}
  }
}

export async function forgetPolicies(storeId: number) {
  await cacheDel(key(storeId))
}
