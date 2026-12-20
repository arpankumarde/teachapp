import { checkStoreDomain } from "@/lib/domain-check"
import { readSignedCall } from "@/lib/signed-call"

// Called by Testkart when a teacher presses "Check now". Body: { storeId: number }.
// Not under /domains, which Caddy keeps for the server itself.
export async function POST(request: Request) {
  const call = await readSignedCall(request)
  if ("refusal" in call) return call.refusal
  const { storeId } = call.input
  if (!Number.isInteger(storeId) || (storeId as number) <= 0)
    return Response.json({ error: "storeId is required" }, { status: 400 })
  return Response.json({ domain: await checkStoreDomain(storeId as number) })
}
