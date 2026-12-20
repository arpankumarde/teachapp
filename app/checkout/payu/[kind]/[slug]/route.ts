import { BASE_URL } from "@/lib/api"
import { KINDS, type Kind } from "@/lib/product"
import { getStore } from "@/lib/store"

// Where PayU sends the student's browser after a store payment (surl and furl in
// app/actions.ts). Testkart's callback checks PayU's hash and settles the order, so the
// answer is passed on untouched. It is a cross-site POST, so the student's cookie is not
// here; the return page has it and confirms the order again.

const MAX_BODY = 50_000

type Context = RouteContext<"/checkout/payu/[kind]/[slug]">

async function target(ctx: Context) {
  const [store, { kind, slug }] = await Promise.all([getStore(), ctx.params])
  if (!store || !KINDS.includes(kind as Kind)) return null
  return { origin: store.origin, kind, slug: decodeURIComponent(slug) }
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

  const url = new URL("/checkout/return", to.origin)
  url.searchParams.set("kind", to.kind)
  url.searchParams.set("slug", to.slug)
  if (txnid) url.searchParams.set("txnid", txnid)
  return seeOther(url)
}

export async function GET(_: Request, ctx: Context) {
  const to = await target(ctx)
  if (!to) return new Response("Not found", { status: 404 })
  return seeOther(
    new URL(`/${to.kind}/${encodeURIComponent(to.slug)}`, to.origin)
  )
}
