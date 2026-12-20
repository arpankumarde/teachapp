import Redis from "ioredis"

// Optional shared cache. Every call fails fast and returns null when Redis is
// absent or down, so a Redis outage only costs a database read.
const globalForRedis = globalThis as unknown as { teachappRedis?: Redis }

function client(): Redis | null {
  if (!process.env.REDIS_URL) return null
  if (!globalForRedis.teachappRedis) {
    const redis = new Redis(process.env.REDIS_URL, {
      lazyConnect: false,
      enableOfflineQueue: false,
      maxRetriesPerRequest: 1,
      connectTimeout: 2_000,
      keyPrefix: "teachapp:",
    })
    redis.on("error", (e) => console.error("[redis]", e.message))
    globalForRedis.teachappRedis = redis
  }
  return globalForRedis.teachappRedis
}

export async function cacheGet<T>(key: string): Promise<T | null> {
  try {
    const raw = await client()?.get(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

export async function cacheSet(key: string, value: unknown, ttlSeconds: number) {
  try {
    await client()?.set(key, JSON.stringify(value), "EX", ttlSeconds)
  } catch {}
}

export async function cacheDel(...keys: string[]) {
  if (!keys.length) return
  try {
    await client()?.del(...keys)
  } catch {}
}
