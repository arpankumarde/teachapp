"use server"

import { api, ApiError } from "@/lib/api"
import {
  isIndianState,
  isPlaceholderName,
  nameProblem,
  type BuyerNeeds,
} from "@/lib/buyer-details"
import { isAuthError } from "@/lib/error-text"
import { getToken, getUser } from "@/lib/session"

const NOTHING: BuyerNeeds = { name: false, state: false }

// A failed read never blocks a payment, and a signed-out student is sent to sign in by
// the purchase itself.
export async function buyerNeeds(): Promise<BuyerNeeds> {
  const token = await getToken()
  if (!token) return NOTHING
  const [user, billing] = await Promise.all([
    getUser(),
    api<{ billingDetails: { state?: string | null } | null }>(
      "account/billing-details",
      { token }
    ).catch(() => null),
  ])
  if (!user) return NOTHING
  return {
    name: isPlaceholderName(user.displayName),
    state: billing !== null && !isIndianState(billing.billingDetails?.state),
  }
}

export async function saveBuyerDetails(input: {
  name?: string
  state?: string
}): Promise<{ error?: string }> {
  const name = input.name === undefined ? null : String(input.name).trim()
  const problem = name === null ? null : nameProblem(name)
  if (problem) return { error: problem }
  if (input.state !== undefined && !isIndianState(input.state))
    return { error: "Select your state." }

  const signedOut = { error: "Your session has ended. Sign in and try again." }
  const token = await getToken()
  if (!token) return signedOut
  try {
    if (name !== null)
      await api("student/profile/update", {
        method: "POST",
        token,
        body: { displayName: name },
      })
    if (input.state !== undefined)
      await api("account/billing-state", {
        method: "POST",
        token,
        body: { state: input.state },
      })
    return {}
  } catch (e) {
    if (e instanceof ApiError && isAuthError(e.status, e.message))
      return signedOut
    return { error: e instanceof Error ? e.message : "Could not save." }
  }
}
