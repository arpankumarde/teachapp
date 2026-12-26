import type { Kind } from "./product"

// Access plans: the periods an item is sold for. Safe to import from client components.
// Same rules as Testkart's helpers/accessPlans.

// Id null is the main plan, the item's own price. Months null is no expiry.
export type Plan = {
  id: number | null
  months: number | null
  price: number
  discountPrice: number | null
}

export type Access = {
  owned: boolean
  active: boolean
  expiresAt: string | null
  // Owned for good, so there is nothing to renew.
  lifetime: boolean
}

export const NO_ACCESS: Access = {
  owned: false,
  active: false,
  expiresAt: null,
  lifetime: false,
}

// Live tests are one-off events and have no plans.
export const PLAN_CONTENT: Partial<Record<Kind, string>> = {
  test: "mock_test",
  course: "course",
  notes: "digital_product",
  bundle: "course_bundle",
}

export const PLAN_GONE =
  "This access plan is no longer offered. Pick another one on its page."

export function planPrice({ price, discountPrice }: Plan) {
  return discountPrice !== null && discountPrice > 0 && discountPrice < price
    ? discountPrice
    : price
}

export function mainPlan(plans: Plan[]) {
  return plans.find((p) => p.id === null) ?? null
}

export function findPlan(plans: Plan[], id: number | null | undefined) {
  return plans.find((p) => p.id === (id ?? null)) ?? null
}

export function readPlanId(raw: unknown) {
  return typeof raw === "string" && /^[1-9]\d{0,8}$/.test(raw)
    ? Number(raw)
    : null
}

export function lengthLabel(months: number | null) {
  if (months === null) return "No expiry"
  const [n, unit] = months % 12 ? [months, "month"] : [months / 12, "year"]
  return `${n} ${unit}${n === 1 ? "" : "s"}`
}

export function accessDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  })
}

export function hasEnded(expiresAt: string | null | undefined) {
  return !!expiresAt && new Date(expiresAt).getTime() <= Date.now()
}
