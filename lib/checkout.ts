import { readPlanId } from "./plans"
import { KINDS, type Kind } from "./product"

// A checkout is for the store cart or for one product. Safe to import from client components.
// `plan` is one of the item's other access plans; without it the main plan is bought.
export type CheckoutFrom = "cart" | { kind: Kind; slug: string; plan?: number }

export type Ref = { kind: Kind; id: number; plan?: number }

// Testkart's endpoints/store/quote_POST.schema.ts describes this answer; change both sides together.
export type Quote = {
  items: {
    kind: Kind
    id: number
    // The plan this price is for, null for the main one.
    planId?: number | null
    price: number
    discount: number
    problem: string | null
  }[]
  subtotal: number
  offers: { code: string; amount: number }[]
  code: { code: string; amount: number } | null
  codeError: string | null
  codeNotNeeded: boolean
  discount: number
  total: number
  publicCodes: PublicCode[]
}

export type PublicCode = {
  code: string
  discountType: "percentage" | "fixed"
  discountValue: number
  minPurchaseAmount: number | null
  maxDiscountAmount: number | null
}

function segment(from: CheckoutFrom) {
  return from === "cart"
    ? "cart"
    : `${from.kind}/${encodeURIComponent(from.slug)}`
}

export function checkoutPath(from: CheckoutFrom, code?: string | null) {
  const path = from === "cart" ? "/cart" : `/checkout/${segment(from)}`
  const query = new URLSearchParams()
  if (from !== "cart" && from.plan) query.set("plan", String(from.plan))
  if (code) query.set("code", code)
  return query.size ? `${path}?${query}` : path
}

export function signInPath(next: string) {
  return `/login?next=${encodeURIComponent(next)}`
}

// Where PayU posts the student back to (app/checkout/payu).
export function payuReturnPath(from: CheckoutFrom) {
  const plan = from !== "cart" && from.plan ? `/${from.plan}` : ""
  return `/checkout/payu/${segment(from)}${plan}`
}

export function fromSegments(segments: string[]): CheckoutFrom | null {
  const [kind, slug, plan] = segments
  if (segments.length === 1 && kind === "cart") return "cart"
  if (segments.length > 3 || !slug || !KINDS.includes(kind as Kind)) return null
  const planId = readPlanId(plan)
  return { kind: kind as Kind, slug, ...(planId && { plan: planId }) }
}

export type PaidWith = { txnid: string } | { order: string } | { free: string }

export function returnQuery(from: CheckoutFrom, paid: PaidWith | null) {
  return {
    ...(from === "cart" ? { from } : { kind: from.kind, slug: from.slug }),
    ...(from !== "cart" && from.plan && { plan: String(from.plan) }),
    ...paid,
  } as Record<string, string>
}

export function returnPath(from: CheckoutFrom, paid: PaidWith | null) {
  return `/checkout/return?${new URLSearchParams(returnQuery(from, paid))}`
}

export function writeRefs(refs: Ref[]) {
  return refs
    .map((r) => [r.kind, r.id, ...(r.plan ? [r.plan] : [])].join("-"))
    .join(".")
}

export function readRefs(text: string): Ref[] {
  const refs = new Map<string, Ref>()
  for (const part of text.split(".")) {
    const [, kind, id, plan] =
      part.match(/^([a-z]+)-([1-9]\d{0,8})(?:-([1-9]\d{0,8}))?$/) ?? []
    if (KINDS.includes(kind as Kind))
      refs.set(`${kind}-${id}`, {
        kind: kind as Kind,
        id: Number(id),
        ...(plan && { plan: Number(plan) }),
      })
  }
  return [...refs.values()]
}
