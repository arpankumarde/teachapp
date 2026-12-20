import { classifyHost } from "@/lib/hosts"
import { fromServerItself } from "@/lib/internal"
import { resolveHost } from "@/lib/store-resolve"

// Caddy asks this before it gets or renews a certificate: 200 allows, anything else
// refuses. A lapsed or suspended store stays allowed, so its redirect works over HTTPS.
export async function GET(request: Request) {
  if (!fromServerItself(request)) return new Response(null, { status: 404 })
  const host = new URL(request.url).searchParams.get("domain") ?? ""
  if (classifyHost(host).kind !== "custom")
    return new Response(null, { status: 403 })
  const { state } = await resolveHost(host)
  if (state === "down") return new Response(null, { status: 503 })
  return new Response(null, { status: state === "missing" ? 403 : 200 })
}
