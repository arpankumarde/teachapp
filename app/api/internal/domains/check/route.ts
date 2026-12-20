import { checkDomains } from "@/lib/domain-check"
import { isCustomDomain } from "@/lib/hosts"
import { fromServerItself } from "@/lib/internal"

// Run on the server by deploy/check-domains.sh: every domain, or one with ?domain=.
export async function POST(request: Request) {
  if (!fromServerItself(request)) return new Response(null, { status: 404 })
  const domain = new URL(request.url).searchParams.get("domain")
  if (domain !== null && !isCustomDomain(domain))
    return Response.json({ error: "Not a bare domain name" }, { status: 400 })
  const domains = await checkDomains({ domain: domain ?? undefined })
  return Response.json({ domains })
}
