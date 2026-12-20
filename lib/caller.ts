import "server-only"
import { isIP } from "node:net"
import { headers } from "next/headers"
import { canSign, type Caller } from "./sign"
import { getStore } from "./store"

// Caddy sets X-Real-IP to the visitor's address (from CF-Connecting-IP for
// Cloudflare's ranges) and overwrites any value the browser sent. Without it,
// as in local dev, calls go unsigned and sign-in falls back to Turnstile.
export async function getCaller(): Promise<Caller | null> {
  if (!canSign()) return null
  const ip = (await headers()).get("x-real-ip")?.trim() ?? ""
  if (!isIP(ip)) return null
  const store = await getStore()
  return { clientIp: ip, storeId: store?.id ?? null }
}
