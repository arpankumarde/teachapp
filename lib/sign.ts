import "server-only"
import { createHash, createHmac } from "node:crypto"

// Testkart's helpers/teachAppSignature.tsx checks these; change both sides together.
const SECRET = process.env.TEACHAPP_SHARED_SECRET ?? ""

export type Caller = {
  clientIp: string
  storeId: number | null
  userAgent?: string | null
  context?: string | null
}

export function canSign() {
  return SECRET.length >= 32
}

// fetch throws on header values outside printable ASCII.
function headerSafe(value: string, max: number) {
  return value.replace(/[^\x20-\x7e]/g, "").slice(0, max)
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
    ...(caller.userAgent && {
      "X-TeachApp-Client-User-Agent": headerSafe(caller.userAgent, 1000),
    }),
    // cookies() hands back the decoded value.
    ...(caller.context && {
      "X-TeachApp-Client-Context": headerSafe(
        encodeURIComponent(caller.context),
        1000
      ),
    }),
  }
}
