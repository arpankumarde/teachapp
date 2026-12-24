import { KINDS, type Kind } from "./product"

// A checkout is for the store cart or for one product. Safe to import from client components.
export type CheckoutFrom = "cart" | { kind: Kind; slug: string }

export type Ref = { kind: Kind; id: number }

// Testkart's endpoints/store/quote_POST.schema.ts describes this answer; change both sides together.
export type Quote = {
  items: (Ref & { price: number; discount: number; problem: string | null })[]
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
  return code ? `${path}?code=${encodeURIComponent(code)}` : path
}

export function signInPath(next: string) {
  return `/login?next=${encodeURIComponent(next)}`
}

// Where PayU posts the student back to (app/checkout/payu).
export function payuReturnPath(from: CheckoutFrom) {
  return `/checkout/payu/${segment(from)}`
}

export function fromSegments(segments: string[]): CheckoutFrom | null {
  const [kind, slug] = segments
  if (segments.length === 1 && kind === "cart") return "cart"
  if (segments.length !== 2 || !slug || !KINDS.includes(kind as Kind))
    return null
  return { kind: kind as Kind, slug }
}

export type PaidWith = { txnid: string } | { order: string } | { free: string }

export function returnQuery(from: CheckoutFrom, paid: PaidWith | null) {
  return {
    ...(from === "cart" ? { from } : { kind: from.kind, slug: from.slug }),
    ...paid,
  } as Record<string, string>
}

export function returnPath(from: CheckoutFrom, paid: PaidWith | null) {
  return `/checkout/return?${new URLSearchParams(returnQuery(from, paid))}`
}

export function writeRefs(refs: Ref[]) {
  return refs.map((r) => `${r.kind}-${r.id}`).join(".")
}

export function readRefs(text: string): Ref[] {
  const refs = new Map<string, Ref>()
  for (const part of text.split(".")) {
    const [, kind, id] = part.match(/^([a-z]+)-([1-9]\d{0,8})$/) ?? []
    if (KINDS.includes(kind as Kind))
      refs.set(part, { kind: kind as Kind, id: Number(id) })
  }
  return [...refs.values()]
}
