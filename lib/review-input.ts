import type { Kind } from "./product"

// What students can review, and the field Testkart's reviews/submit names it by.
export const REVIEW_FIELD = {
  test: "mockTestId",
  course: "courseId",
  notes: "digitalProductId",
} as const satisfies Partial<Record<Kind, string>>

export type ReviewKind = keyof typeof REVIEW_FIELD

export function isReviewKind(kind: Kind): kind is ReviewKind {
  return Object.hasOwn(REVIEW_FIELD, kind)
}

export const MAX_REVIEW = 1000
