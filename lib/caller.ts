import "server-only"
import { isIP } from "node:net"
import { cookies, headers } from "next/headers"
import { CLIENT_CONTEXT_COOKIE } from "./client-context"
import { canSign, type Caller } from "./sign"
import { getStore } from "./store"

// Caddy sets X-Real-IP to the visitor's address (from CF-Connecting-IP for
// Cloudflare's ranges) and overwrites any value the browser sent. Without it,
// as in local dev, calls go unsigned: Testkart refuses to send sign-in codes, and orders
// record this server's address and device instead of the student's.
export async function getCaller(): Promise<Caller | null> {
  if (!canSign()) return null
  const requestHeaders = await headers()
  const ip = requestHeaders.get("x-real-ip")?.trim() ?? ""
  if (!isIP(ip)) return null
  const store = await getStore()
  return {
    clientIp: ip,
    storeId: store?.id ?? null,
    userAgent: requestHeaders.get("user-agent"),
    context: (await cookies()).get(CLIENT_CONTEXT_COOKIE)?.value ?? null,
  }
}
