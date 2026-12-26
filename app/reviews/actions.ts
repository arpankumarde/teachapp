"use server"

import { updateTag } from "next/cache"
import { api, ApiError } from "@/lib/api"
import { isPlaceholderName, nameProblem } from "@/lib/buyer-details"
import { teacherTag } from "@/lib/catalog"
import { forgetCatalog } from "@/lib/catalog-cache"
import { isAuthError } from "@/lib/error-text"
import { MAX_REVIEW, REVIEW_FIELD, type ReviewKind } from "@/lib/review-input"
import { getToken, getUser } from "@/lib/session"
import { requireStore } from "@/lib/store"

export type ReviewResult =
  { ok: true } | { needsName: true } | { error: string }

// Testkart checks that the student has the item (or, for a test series, has finished a test
// in it) and replaces their earlier review of it.
export async function submitReview(input: {
  kind: ReviewKind
  id: number
  rating: number
  text: string
  name?: string
}): Promise<ReviewResult> {
  const field = Object.hasOwn(REVIEW_FIELD, input.kind)
    ? REVIEW_FIELD[input.kind]
    : null
  const { id, rating } = input
  const text = String(input.text ?? "").trim()
  if (!field || !Number.isInteger(id) || id < 1)
    return { error: "This cannot be reviewed." }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5)
    return { error: "Pick a rating first." }
  if (text.length > MAX_REVIEW)
    return { error: `Keep your review under ${MAX_REVIEW} characters.` }

  const signedOut = { error: "Your session has ended. Sign in and try again." }
  const [store, token] = await Promise.all([requireStore(), getToken()])
  if (!token) return signedOut

  try {
    // Reviews are signed with the student's name, so a made-up User_123 one will not do.
    const user = await getUser()
    if (!user) return signedOut
    if (isPlaceholderName(user.displayName)) {
      if (input.name === undefined) return { needsName: true }
      const name = String(input.name).trim()
      const problem = nameProblem(name)
      if (problem) return { error: problem }
      await api("student/profile/update", {
        method: "POST",
        token,
        body: { displayName: name },
      })
    }
    await api("reviews/submit", {
      method: "POST",
      token,
      body: { [field]: id, rating, reviewText: text || undefined },
    })
  } catch (e) {
    if (e instanceof ApiError && isAuthError(e.status, e.message))
      return signedOut
    return { error: e instanceof Error ? e.message : "Could not save." }
  }
  await forgetCatalog(store.teacherSlug)
  updateTag(teacherTag(store.teacherSlug))
  return { ok: true }
}
