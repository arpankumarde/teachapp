import { checkoutPath, fromSegments, returnPath } from "@/lib/checkout"
import { seeOther, settlePayu } from "@/lib/payu"
import { getStore } from "@/lib/store"

// Where PayU sends the student's browser after a store payment (surl and furl in
// app/checkout/actions.ts). It is a cross-site POST, so the student's cookie is not
// here; the return page has it and confirms the order again.

type Context = RouteContext<"/checkout/payu/[...from]">

async function target(ctx: Context) {
  const [store, { from }] = await Promise.all([getStore(), ctx.params])
  const checkout = fromSegments(from.map(decodeURIComponent))
  return store && checkout ? { origin: store.origin, from: checkout } : null
}

export async function POST(request: Request, ctx: Context) {
  const to = await target(ctx)
  if (!to) return new Response("Not found", { status: 404 })
  const settled = await settlePayu(request)
  if (!settled) return new Response("Too large", { status: 413 })
  const { txnid } = settled
  return seeOther(
    new URL(returnPath(to.from, txnid ? { txnid } : null), to.origin)
  )
}

export async function GET(_: Request, ctx: Context) {
  const to = await target(ctx)
  if (!to) return new Response("Not found", { status: 404 })
  return seeOther(new URL(checkoutPath(to.from), to.origin))
}
