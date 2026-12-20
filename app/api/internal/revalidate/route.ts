import { createHash, createHmac, timingSafeEqual } from "node:crypto"
import { revalidateTag } from "next/cache"
import { teacherTag } from "@/lib/catalog"
import { storeNameProblem } from "@/lib/hosts"
import { forgetPolicies } from "@/lib/policies"
import { forgetHandles } from "@/lib/store-resolve"

// Called by Testkart after a store or its catalogue changes. Signed with the
// shared secret: HMAC-SHA256 over "<timestamp>.<sha256 of body>", hex encoded,
// in X-TeachApp-Signature, with the Unix seconds in X-TeachApp-Timestamp.
// Body: { handles?: string[], teacherSlug?: string, storeId?: number }.

const MAX_SKEW_SECONDS = 300

function secrets() {
  return [
    process.env.TEACHAPP_SHARED_SECRET,
    process.env.TEACHAPP_SHARED_SECRET_PREVIOUS,
  ].filter((s): s is string => !!s)
}

function signatureValid(timestamp: string, body: string, signature: string) {
  const ts = Number(timestamp)
  if (!Number.isInteger(ts)) return false
  if (Math.abs(Date.now() / 1000 - ts) > MAX_SKEW_SECONDS) return false
  const bodyHash = createHash("sha256").update(body).digest("hex")
  const given = Buffer.from(signature, "hex")
  return secrets().some((secret) => {
    const expected = createHmac("sha256", secret)
      .update(`${timestamp}.${bodyHash}`)
      .digest()
    return expected.length === given.length && timingSafeEqual(expected, given)
  })
}

export async function POST(request: Request) {
  if (!secrets().length) {
    return Response.json({ error: "Not configured" }, { status: 503 })
  }
  const body = await request.text()
  const ok = signatureValid(
    request.headers.get("x-teachapp-timestamp") ?? "",
    body,
    request.headers.get("x-teachapp-signature") ?? ""
  )
  if (!ok) return Response.json({ error: "Forbidden" }, { status: 403 })

  let input: { handles?: unknown; teacherSlug?: unknown; storeId?: unknown }
  try {
    input = JSON.parse(body || "{}")
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 })
  }

  const handles = Array.isArray(input.handles)
    ? input.handles.filter(
        (h): h is string => typeof h === "string" && !storeNameProblem(h)
      )
    : []
  await forgetHandles(handles)

  if (Number.isInteger(input.storeId) && (input.storeId as number) > 0) {
    await forgetPolicies(input.storeId as number)
  }

  if (typeof input.teacherSlug === "string" && input.teacherSlug) {
    revalidateTag(teacherTag(input.teacherSlug), { expire: 0 })
  }

  return Response.json({ ok: true, handles: handles.length })
}
