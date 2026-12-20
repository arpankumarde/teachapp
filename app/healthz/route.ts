import { BASE_URL } from "@/lib/api"
import { db, hasDatabase } from "@/lib/db"

async function check(fn: () => Promise<unknown>) {
  try {
    await Promise.race([
      fn(),
      new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 2_000)),
    ])
    return true
  } catch {
    return false
  }
}

// Always 200 while the process serves requests, so the container is not
// restarted when a dependency is down; the body says which one.
export async function GET() {
  const [database, testkart] = await Promise.all([
    hasDatabase() ? check(() => db().query("select 1")) : Promise.resolve(null),
    check(() => fetch(`${BASE_URL}/_api/exams/list`, { method: "HEAD", cache: "no-store" })),
  ])
  return Response.json(
    {
      ok: true,
      version: process.env.DEPLOYMENT_VERSION ?? "dev",
      database,
      testkart,
    },
    { headers: { "Cache-Control": "no-store" } }
  )
}
