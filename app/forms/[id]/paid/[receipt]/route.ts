import { formPath, isFormId } from "@/lib/forms"
import { seeOther, settlePayu } from "@/lib/payu"
import { getStore } from "@/lib/store"

// Where PayU sends the student's browser after a form payment (surl and furl in
// app/forms/actions.ts). It is a cross-site POST, so the student's cookie is not here; the form's
// page has it and asks Testkart for the receipt.

type Context = RouteContext<"/forms/[id]/paid/[receipt]">

async function target(ctx: Context) {
  const [store, { id, receipt }] = await Promise.all([getStore(), ctx.params])
  return store && isFormId(id) && isFormId(receipt)
    ? new URL(formPath(id, receipt), store.origin)
    : null
}

export async function POST(request: Request, ctx: Context) {
  const to = await target(ctx)
  if (!to) return new Response("Not found", { status: 404 })
  if (!(await settlePayu(request)))
    return new Response("Too large", { status: 413 })
  return seeOther(to)
}

export async function GET(_: Request, ctx: Context) {
  const to = await target(ctx)
  return to ? seeOther(to) : new Response("Not found", { status: 404 })
}
