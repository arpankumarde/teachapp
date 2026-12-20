import { createHash, createHmac, timingSafeEqual } from "node:crypto"

// Calls from Testkart, signed with the shared secret: HMAC-SHA256 over
// "<timestamp>.<sha256 of body>", hex encoded, in X-TeachApp-Signature, with the
// Unix seconds in X-TeachApp-Timestamp.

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

// The JSON body of a correctly signed call, or the refusal to send back.
export async function readSignedCall(
  request: Request
): Promise<{ input: Record<string, unknown> } | { refusal: Response }> {
  if (!secrets().length)
    return { refusal: Response.json({ error: "Not configured" }, { status: 503 }) }
  const body = await request.text()
  const ok = signatureValid(
    request.headers.get("x-teachapp-timestamp") ?? "",
    body,
    request.headers.get("x-teachapp-signature") ?? ""
  )
  if (!ok)
    return { refusal: Response.json({ error: "Forbidden" }, { status: 403 }) }
  try {
    const input: unknown = JSON.parse(body || "{}")
    if (input && typeof input === "object" && !Array.isArray(input))
      return { input: input as Record<string, unknown> }
  } catch {}
  return { refusal: Response.json({ error: "Invalid JSON" }, { status: 400 }) }
}
