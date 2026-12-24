import { BASE_URL } from "@/lib/api"
import { checkoutPath, fromSegments, returnPath } from "@/lib/checkout"
import { getStore } from "@/lib/store"

// Where PayU sends the student's browser after a store payment (surl and furl in
// app/checkout/actions.ts). Testkart's callback checks PayU's hash and settles the order, so the
// answer is passed on untouched. It is a cross-site POST, so the student's cookie is not
// here; the return page has it and confirms the order again.

const MAX_BODY = 50_000

type Context = RouteContext<"/checkout/payu/[...from]">

async function target(ctx: Context) {
  const [store, { from }] = await Promise.all([getStore(), ctx.params])
  const checkout = fromSegments(from.map(decodeURIComponent))
  return store && checkout ? { origin: store.origin, from: checkout } : null
}

function seeOther(url: URL) {
  return new Response(null, {
    status: 303,
    headers: { Location: url.toString(), "Cache-Control": "no-store" },
  })
}

export async function POST(request: Request, ctx: Context) {
  const to = await target(ctx)
  if (!to) return new Response("Not found", { status: 404 })
  const body = await request.text()
  if (body.length > MAX_BODY) return new Response("Too large", { status: 413 })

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

  return seeOther(
    new URL(returnPath(to.from, txnid ? { txnid } : null), to.origin)
  )
}

export async function GET(_: Request, ctx: Context) {
  const to = await target(ctx)
  if (!to) return new Response("Not found", { status: 404 })
  return seeOther(new URL(checkoutPath(to.from), to.origin))
}
