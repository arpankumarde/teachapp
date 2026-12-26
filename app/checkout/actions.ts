"use server"

import { redirect } from "next/navigation"
import { api, ApiError } from "@/lib/api"
import {
  isIndianState,
  isPlaceholderName,
  nameProblem,
  type BuyerNeeds,
} from "@/lib/buyer-details"
import { getCaller } from "@/lib/caller"
import { findLines, orderItemOf } from "@/lib/cart"
import type { CheckoutSession } from "@/lib/cashfree"
import { getStoreProfile } from "@/lib/catalog"
import {
  checkoutPath,
  fromSegments,
  payuReturnPath,
  readRefs,
  returnPath,
  signInPath,
} from "@/lib/checkout"
import { isAuthError } from "@/lib/error-text"
import { clearToken, getToken, getUser } from "@/lib/session"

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

export type PayuFields = Record<string, string> & { payuUrl: string }

export type PayState =
  | { status: "idle" }
  | { status: "error"; message: string }
  | { status: "payu"; payu: PayuFields }
  | { status: "cashfree"; session: CheckoutSession }

// Testkart's endpoints/store/checkout_POST.schema.ts describes this answer.
type Started =
  | { gateway: "free"; orderId: number }
  | { gateway: "cashfree"; cashfree: CheckoutSession }
  | (PayuFields & { gateway?: "payu" })

// Pays for the items the page showed, at no more than the total it showed. Testkart
// prices the order and accepts only this store's own codes.
export async function pay(_: PayState, form: FormData): Promise<PayState> {
  const read = (name: string) => String(form.get(name) ?? "")
  const from = fromSegments(
    read("kind") ? [read("kind"), read("slug"), read("plan")] : ["cart"]
  )
  const code = read("code") || undefined
  const total = Number(read("total") || NaN)
  if (!from || !Number.isFinite(total))
    return { status: "error", message: "Reload the page and try again." }

  const signIn = signInPath(checkoutPath(from, code))
  const token = await getToken()
  if (!token) redirect(signIn)

  const profile = await getStoreProfile()
  const refs = readRefs(read("items"))
  const lines = findLines(profile, refs)
  if (!lines.length || lines.length !== refs.length)
    return {
      status: "error",
      message: "Something here is no longer on sale. Check your items.",
    }

  let started: Started
  try {
    started = await api<Started>("store/checkout", {
      method: "POST",
      token,
      caller: await getCaller(),
      body: { items: lines.map(orderItemOf), code, expectedTotal: total },
    })
  } catch (e) {
    if (e instanceof ApiError && isAuthError(e.status, e.message)) {
      await clearToken()
      redirect(signIn)
    }
    return {
      status: "error",
      message: e instanceof Error ? e.message : "Something went wrong",
    }
  }

  if (started.gateway === "free")
    redirect(returnPath(from, { free: String(started.orderId) }))
  if (started.gateway === "cashfree")
    return { status: "cashfree", session: started.cashfree }

  const payu: Partial<PayuFields> = { ...started }
  delete payu.gateway
  if (!payu.payuUrl || !payu.hash)
    return {
      status: "error",
      message: "The payment page could not be opened. Please try again.",
    }
  // PayU's hash does not cover the return addresses, so the student comes back to this store.
  const back = `${profile.store.origin}${payuReturnPath(from)}`
  return {
    status: "payu",
    payu: { ...payu, surl: back, furl: back } as PayuFields,
  }
}
