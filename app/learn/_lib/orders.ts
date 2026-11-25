import type { Scope } from "./scope"

export type OrderItem = {
  orderItemId: number
  itemType: "test" | "course" | "product" | "bundle"
  mockTestId: number | null
  courseId: number | null
  digitalProductId: number | null
  bundleId: number | null
  title: string
  priceAtPurchase: number
}

export type OrderDetails = {
  id: number
  status: string
  subtotal: number
  discountAmount: number
  promoCode: string | null
  totalAmount: number
  createdAt: string | null
  paymentTransactionId: string | null
  items: OrderItem[]
  paymentFailure: { message: string } | null
  refund: { refundedAt: string | null; reason: string | null } | null
}

export function isThisSite(order: OrderDetails, scope: Scope) {
  return order.items.some(
    (i) =>
      (i.courseId != null && scope.courseIds.includes(i.courseId)) ||
      (i.mockTestId != null && scope.testIds.includes(i.mockTestId)) ||
      (i.digitalProductId != null &&
        scope.productIds.includes(i.digitalProductId)) ||
      (i.bundleId != null && (scope.bundleIds ?? []).includes(i.bundleId))
  )
}

export function itemHref(i: OrderItem) {
  if (i.courseId) return `/learn/course/${i.courseId}`
  if (i.mockTestId) return `/learn/test/${i.mockTestId}`
  if (i.digitalProductId) return `/learn/notes/${i.digitalProductId}`
  if (i.bundleId) return "/learn/bundles"
  return null
}

export function statusVariant(status: string) {
  if (status === "completed") return "default" as const
  if (status === "pending") return "secondary" as const
  if (status === "failed" || status === "cancelled")
    return "destructive" as const
  return "outline" as const
}
