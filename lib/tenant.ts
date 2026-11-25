import { headers } from "next/headers"

const ROOT_DOMAIN = process.env.TEACHAPP_ROOT_DOMAIN ?? "teachapp.in"

// Stand-in for the Floot tenant/resolve-host endpoint: "host=teacher-slug,host2=slug2".
function customDomains() {
  const map = new Map<string, string>()
  for (const pair of (process.env.TENANT_DOMAINS ?? "").split(",")) {
    const [host, slug] = pair.split("=").map((s) => s?.trim().toLowerCase())
    if (host && slug) map.set(host, slug)
  }
  return map
}

export function slugForHost(rawHost: string): string | null {
  const host = rawHost.toLowerCase().split(":")[0]

  const custom = customDomains().get(host)
  if (custom) return custom

  if (host.endsWith(`.${ROOT_DOMAIN}`)) {
    const handle = host.slice(0, -(ROOT_DOMAIN.length + 1))
    if (handle && !handle.includes(".") && handle !== "www") return handle
  }

  if (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host.endsWith(".localhost")
  ) {
    return process.env.DEV_TEACHER_SLUG ?? null
  }
  return null
}

export async function getTenantSlug(): Promise<string | null> {
  const h = await headers()
  return slugForHost(h.get("x-forwarded-host") ?? h.get("host") ?? "")
}
