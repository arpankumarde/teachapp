import { db, hasDatabase } from "./db"
import { cacheDel, cacheGet, cacheSet } from "./redis"

// Old addresses of a store, kept in store_redirects, so links to the website a teacher had before
// still work. Imported by proxy.ts, so nothing here may read request-scoped APIs.

type Redirects = Record<string, string>

const TTL_SECONDS = 300
const MEMORY_MS = 30_000
const MEMORY_MAX = 1_000

// A redirect can never take over these.
const OWN_PAGES =
  /^\/(api|cart|checkout|dashboard|learn|library|login|_next)(\/|$)/

const globalForRedirects = globalThis as unknown as {
  teachappRedirects?: Map<number, { at: number; value: Redirects }>
}
const memory = (globalForRedirects.teachappRedirects ??= new Map())

function key(storeId: number) {
  return `store:redirects:${storeId}`
}

// The form from_path is saved in.
function savedForm(pathname: string) {
  try {
    return decodeURIComponent(pathname).toLowerCase().replace(/\/+$/, "")
  } catch {
    return ""
  }
}

function remember(storeId: number, value: Redirects) {
  if (memory.size >= MEMORY_MAX) memory.clear()
  memory.set(storeId, { at: Date.now(), value })
  return value
}

async function load(storeId: number): Promise<Redirects> {
  const mem = memory.get(storeId)
  if (mem && Date.now() - mem.at < MEMORY_MS) return mem.value
  const cached = await cacheGet<Redirects>(key(storeId))
  if (cached) return remember(storeId, cached)
  try {
    const { rows } = await db().query<{ from_path: string; to_path: string }>(
      `select from_path, to_path from store_redirects
       where store_id = $1 and (expires_at is null or expires_at > now())`,
      [storeId]
    )
    const value = Object.fromEntries(rows.map((r) => [r.from_path, r.to_path]))
    await cacheSet(key(storeId), value, TTL_SECONDS)
    return remember(storeId, value)
  } catch (e) {
    console.error("[redirects]", e instanceof Error ? e.message : e)
    return remember(storeId, mem?.value ?? {})
  }
}

export async function redirectFor(
  storeId: number,
  pathname: string
): Promise<string | null> {
  if (!storeId || !hasDatabase() || OWN_PAGES.test(pathname)) return null
  const from = savedForm(pathname)
  if (!from) return null
  const redirects = await load(storeId)
  return Object.hasOwn(redirects, from) ? redirects[from] : null
}

export async function forgetRedirects(storeId: number) {
  memory.delete(storeId)
  await cacheDel(key(storeId))
}
