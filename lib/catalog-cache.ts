import { ApiError } from "./api"
import type { Query } from "./catalog-queries"
import { db, hasDatabase } from "./db"
import { cacheDel, cacheGetField, cacheSetField } from "./redis"

// Reads of the catalogue: Redis, then the database, then Testkart's API when the database cannot
// answer, and last an older copy from Redis. Everything of one teacher sits in one Redis hash, so
// it is forgotten in one step.

type Entry<T> = { at: number; value: T }

const KEEP_SECONDS = 24 * 60 * 60

export const FRESH = { profile: 60_000, details: 300_000, reviews: 600_000 }

// Reads under way, so visitors arriving together share one.
const globalForCatalog = globalThis as unknown as {
  teachappCatalog?: Map<string, Promise<unknown>>
}
const loading = (globalForCatalog.teachappCatalog ??= new Map())

function key(teacherSlug: string) {
  return `catalog:${teacherSlug}`
}

export const query: Query = (text, params) => db().query(text, params)

export async function readCatalog<T>(
  teacherSlug: string,
  field: string,
  freshMs: number,
  // Null when there is no such thing.
  fromDatabase: () => Promise<T | null>,
  fromApi: () => Promise<T>
): Promise<T> {
  if (!hasDatabase()) return fromApi()
  const cached = await cacheGetField<Entry<T>>(key(teacherSlug), field)
  if (cached && Date.now() - cached.at < freshMs) return cached.value

  const id = `${key(teacherSlug)}/${field}`
  const running = loading.get(id) as Promise<T> | undefined
  if (running) return running

  async function load(): Promise<T> {
    let value: T | null
    try {
      value = await fromDatabase()
    } catch (e) {
      console.error("[catalog]", id, e instanceof Error ? e.message : e)
      try {
        return await fromApi()
      } catch (apiError) {
        const gone = apiError instanceof ApiError && apiError.status === 404
        if (cached && !gone) return cached.value
        throw apiError
      }
    }
    if (value === null) throw new ApiError("Not found", 404)
    // Forgotten while it was being read: this copy may already be old.
    if (loading.get(id) === promise)
      await cacheSetField(
        key(teacherSlug),
        field,
        { at: Date.now(), value },
        KEEP_SECONDS
      )
    return value
  }
  const promise: Promise<T> = load().finally(() => {
    if (loading.get(id) === promise) loading.delete(id)
  })
  loading.set(id, promise)
  return promise
}

export async function forgetCatalog(teacherSlug: string) {
  const prefix = `${key(teacherSlug)}/`
  for (const id of loading.keys()) if (id.startsWith(prefix)) loading.delete(id)
  await cacheDel(key(teacherSlug))
}
