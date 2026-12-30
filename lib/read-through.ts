import { cacheGet, cacheGetField, cacheSet, cacheSetField } from "./redis"

// A read of one store's content: Redis first, then the database, whose answer is kept in Redis until
// the store changes (app/api/internal/revalidate) or it is old. Redis being down only costs a
// database read, and the database being down only shows an older copy.

type Entry<T> = { at: number; value: T }

const FRESH_MS = 300_000
const KEEP_SECONDS = 24 * 60 * 60

// Reads under way, so visitors arriving together share one.
const globalForReads = globalThis as unknown as {
  teachappReads?: Map<string, Promise<unknown>>
}
const loading = (globalForReads.teachappReads ??= new Map())

export async function readThrough<T>(
  // With a field, the value is one of many in a Redis hash that are forgotten together.
  { key, field }: { key: string; field?: string },
  load: () => Promise<T>
): Promise<T> {
  const cached = await (field === undefined
    ? cacheGet<Entry<T>>(key)
    : cacheGetField<Entry<T>>(key, field))
  if (cached && Date.now() - cached.at < FRESH_MS) return cached.value

  const id = field === undefined ? key : `${key}/${field}`
  const running = loading.get(id) as Promise<T> | undefined
  if (running) return running

  async function read(): Promise<T> {
    let value: T
    try {
      value = await load()
    } catch (e) {
      if (!cached) throw e
      console.error("[read]", id, e instanceof Error ? e.message : e)
      return cached.value
    }
    // Forgotten while it was being read: this copy may already be old. Nothing found is not kept,
    // so made-up addresses cannot fill Redis.
    if (loading.get(id) === promise && value !== null) {
      const entry = { at: Date.now(), value }
      if (field === undefined) await cacheSet(key, entry, KEEP_SECONDS)
      else await cacheSetField(key, field, entry, KEEP_SECONDS)
    }
    return value
  }
  const promise: Promise<T> = read().finally(() => {
    if (loading.get(id) === promise) loading.delete(id)
  })
  loading.set(id, promise)
  return promise
}

// Stops reads that began before a change from being kept. Delete the keys from Redis after this.
export function dropReads(...keys: string[]) {
  for (const id of loading.keys())
    if (keys.some((key) => id === key || id.startsWith(`${key}/`)))
      loading.delete(id)
}
