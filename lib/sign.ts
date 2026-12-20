import "server-only"
import { createHash, createHmac } from "node:crypto"

// Testkart's helpers/teachAppSignature.tsx checks these; change both sides together.
const SECRET = process.env.TEACHAPP_SHARED_SECRET ?? ""

export type Caller = { clientIp: string; storeId: number | null }

export function canSign() {
  return SECRET.length >= 32
}

function routeKey(url: URL) {
  const route = url.pathname
    .replace(/^\/+/, "")
    .replace(/^_api\//, "")
    .replace(/\/+$/, "")
  return `${route}${url.search}`
}

export function signatureHeaders(
  method: string,
  url: URL,
  body: string,
  caller: Caller
): Record<string, string> {
  const timestamp = String(Math.floor(Date.now() / 1000))
  const store = caller.storeId === null ? "" : String(caller.storeId)
  const bodyHash = createHash("sha256").update(body, "utf8").digest("hex")
  const input = [
    timestamp,
    method.toUpperCase(),
    routeKey(url),
    store,
    caller.clientIp,
    bodyHash,
  ].join("\n")
  return {
    "X-TeachApp-Timestamp": timestamp,
    "X-TeachApp-Store": store,
    "X-TeachApp-Client-IP": caller.clientIp,
    "X-TeachApp-Signature": createHmac("sha256", SECRET)
      .update(input, "utf8")
      .digest("hex"),
  }
}
