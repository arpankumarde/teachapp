import { Pool } from "pg"

// One pool per process, kept across dev reloads. The teachapp role caps
// connections at 20 and statements at 15 seconds on the server side.
const globalForDb = globalThis as unknown as { teachappPool?: Pool }

export function hasDatabase() {
  return !!process.env.DATABASE_URL
}

export function db(): Pool {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set")
  if (!globalForDb.teachappPool) {
    const pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 5,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 3_000,
      application_name: "teachapp",
    })
    pool.on("error", (e) => console.error("[db] idle client error", e.message))
    globalForDb.teachappPool = pool
  }
  return globalForDb.teachappPool
}
