import "server-only"
import { BASE_URL } from "./api"

const MAX_BODY = 50_000

// Hands PayU's answer to Testkart, whose callback checks PayU's hash and settles the order, so it
// is passed on untouched. The callback's own redirect leads to Testkart and is not followed.
// Null when the answer is too large to be PayU's.
export async function settlePayu(request: Request) {
  const body = await request.text()
  if (body.length > MAX_BODY) return null
  const txnid = new URLSearchParams(body).get("txnid") ?? ""
  try {
    const res = await fetch(`${BASE_URL}/_api/payment/payu/callback`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(20_000),
    })
    if (res.status >= 400)
      console.error("[payu return] callback answered", res.status, txnid)
  } catch (e) {
    console.error(
      "[payu return] callback failed",
      txnid,
      e instanceof Error ? e.message : e
    )
  }
  return { txnid }
}

export function seeOther(url: URL) {
  return new Response(null, {
    status: 303,
    headers: { Location: url.toString(), "Cache-Control": "no-store" },
  })
}
