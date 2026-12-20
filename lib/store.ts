import { headers } from "next/headers"
import { notFound } from "next/navigation"
import { resolveHost, type Store } from "./store-resolve"

export type { Store } from "./store-resolve"

export type StoreContext = Store & { origin: string }

async function requestHost() {
  const h = await headers()
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? ""
  const proto =
    h.get("x-forwarded-proto")?.split(",")[0].trim() ??
    (/^(localhost|127\.0\.0\.1|[^:]+\.localhost)(:\d+)?$/.test(host)
      ? "http"
      : "https")
  return { host, origin: `${proto}://${host}` }
}

// proxy.ts already turned away every host that is not a live store. Pages,
// actions and route handlers still check, because a matcher change can
// silently remove proxy coverage.
export async function getStore(): Promise<StoreContext | null> {
  const { host, origin } = await requestHost()
  const res = await resolveHost(host)
  return res.state === "live" ? { ...res.store, origin } : null
}

export async function requireStore(): Promise<StoreContext> {
  const store = await getStore()
  if (!store) notFound()
  return store
}
