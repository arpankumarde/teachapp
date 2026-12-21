"use server"

import { redirect } from "next/navigation"
import { api, ApiError } from "@/lib/api"
import { getCaller } from "@/lib/caller"
import {
  effectivePrice,
  getStoreItem,
  KINDS,
  learnHref,
  type Item,
  type Kind,
} from "@/lib/catalog"
import type { CheckoutSession } from "@/lib/cashfree"
import { flags } from "@/lib/flags"
import { clearToken, getToken, safeNext, setToken } from "@/lib/session"
import { getStore } from "@/lib/store"

export type PayuFields = Record<string, string> & { payuUrl: string }

export type BuyState =
  | { status: "idle" }
  | { status: "error"; message: string; cartConflict?: string[] }
  | { status: "done"; message: string; href: string }
  | { status: "pay"; payu: PayuFields }
  | { status: "cashfree"; session: CheckoutSession }

export type OtpMethod = "mobile" | "email"

export type OtpState = {
  step: "start" | "otp"
  method: OtpMethod
  identifier?: string
  error?: string
}

function message(e: unknown) {
  return e instanceof Error ? e.message : "Something went wrong"
}

const OTP = {
  mobile: {
    send: "auth/mobile-login/send-otp",
    verify: "auth/mobile-login/verify-otp",
    field: "mobileNumber",
  },
  email: {
    send: "auth/email-login/send-otp",
    verify: "auth/email-login/verify-otp",
    field: "email",
  },
} as const

function readMethod(form: FormData): OtpMethod {
  return form.get("method") === "email" ? "email" : "mobile"
}

export async function sendOtp(_: OtpState, form: FormData): Promise<OtpState> {
  const method = readMethod(form)
  const identifier = String(form.get("identifier") ?? "")
    .trim()
    .toLowerCase()
  const turnstileToken =
    String(form.get("cf-turnstile-response") ?? "") || undefined
  if (method === "mobile" && !/^\d{10}$/.test(identifier)) {
    return {
      step: "start",
      method,
      identifier,
      error: "Enter a 10 digit mobile number",
    }
  }
  if (method === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier)) {
    return {
      step: "start",
      method,
      identifier,
      error: "Enter a valid email address",
    }
  }
  try {
    await api(OTP[method].send, {
      method: "POST",
      body: { [OTP[method].field]: identifier, turnstileToken },
      caller: await getCaller(),
    })
    return { step: "otp", method, identifier }
  } catch (e) {
    return { step: "start", method, identifier, error: message(e) }
  }
}

export async function verifyOtp(
  _: OtpState,
  form: FormData
): Promise<OtpState> {
  const method = readMethod(form)
  const identifier = String(form.get("identifier") ?? "").trim()
  const otp = String(form.get("otp") ?? "").trim()
  const audience =
    form.get("audience") === "teacher" && flags.teacherDashboard
      ? "teacher"
      : "student"
  let token: string | undefined
  try {
    const res = await api<{ token?: string }>(OTP[method].verify, {
      method: "POST",
      body: {
        [OTP[method].field]: identifier,
        otpCode: otp,
        role: audience === "teacher" ? "teacher" : "user",
      },
      caller: await getCaller(),
    })
    token = res.token
  } catch (e) {
    return { step: "otp", method, identifier, error: message(e) }
  }
  if (!token) {
    return {
      step: "otp",
      method,
      identifier,
      error: "Signed in but no session was returned",
    }
  }
  await setToken(token, audience)
  redirect(
    safeNext(form.get("next"), audience === "teacher" ? "/dashboard" : "/learn")
  )
}

export async function logout() {
  const token = await getToken()
  if (token) {
    await api("auth/logout", { method: "POST", token, body: {} }).catch(
      () => {}
    )
  }
  await clearToken()
  redirect("/")
}

type CartItem = {
  cartItemId: number
  type: "test" | "course" | "digitalProduct"
  mockTestId?: number
  courseId?: number
  digitalProductId?: number
  title: string
}

const CART_KEY: Partial<
  Record<Kind, "mockTestId" | "courseId" | "digitalProductId">
> = {
  test: "mockTestId",
  course: "courseId",
  notes: "digitalProductId",
}

const FREE_ENDPOINT: Partial<Record<Kind, string>> = {
  test: "tests/enroll-free",
  course: "courses/enroll-free",
  notes: "shop/enroll-free",
}

// Testkart answers a purchase with PayU's form fields, a Cashfree session, or "free" when
// offers leave nothing to pay (that order is already completed).
type PurchaseResult = Partial<PayuFields> & {
  gateway?: string
  isFree?: boolean
  paymentData?: PayuFields
  cashfree?: CheckoutSession
}

async function toPayment(
  raw: unknown,
  kind: Kind,
  item: Item
): Promise<BuyState> {
  const res = raw as PurchaseResult
  if (res.isFree || res.gateway === "free")
    return {
      status: "done",
      message: "Added to your dashboard.",
      href: learnHref(kind, item),
    }
  if (res.cashfree) return { status: "cashfree", session: res.cashfree }

  const payu = { ...(res.paymentData ?? res) } as PayuFields
  delete payu.gateway
  const store = await getStore()
  if (!payu.payuUrl || !payu.hash || !store) {
    return {
      status: "error",
      message: "The payment page could not be opened. Please try again.",
    }
  }
  // PayU's hash does not cover the return addresses, so the student comes back to this store.
  const back = `${store.origin}/checkout/payu/${kind}/${encodeURIComponent(item.slug)}`
  return {
    status: "pay",
    payu: { ...payu, surl: back, furl: back },
  }
}

// How Testkart refuses an item the student already has.
const ALREADY_YOURS =
  /^you (are already enrolled in|have already downloaded|already have) this/i

export async function buy(_: BuyState, form: FormData): Promise<BuyState> {
  const kind = String(form.get("kind")) as Kind
  const slug = String(form.get("slug"))
  const clearCart = form.get("clearCart") === "1"
  if (!KINDS.includes(kind)) return { status: "error", message: "Unknown item" }

  const token = await getToken()
  if (!token) redirect(`/login?next=/${kind}/${encodeURIComponent(slug)}`)

  const { item } = await getStoreItem(kind, slug)
  // Orders record the address and device they come from.
  const caller = await getCaller()
  const free = effectivePrice(item) === 0
  const href = learnHref(kind, item)

  try {
    if (kind === "live") {
      if (free) {
        await api("live-tests/enroll", {
          method: "POST",
          token,
          caller,
          body: { liveTestId: item.id },
        })
        return {
          status: "done",
          message: "You are registered for this live test.",
          href,
        }
      }
      const res = await api("live-tests/purchase", {
        method: "POST",
        token,
        caller,
        body: { liveTestId: item.id },
      })
      return toPayment(res, kind, item)
    }

    if (kind === "bundle") {
      const res = await api("bundles/purchase", {
        method: "POST",
        token,
        caller,
        body: { bundleId: item.id },
      })
      return toPayment(res, kind, item)
    }

    const key = CART_KEY[kind]!
    if (free) {
      await api(FREE_ENDPOINT[kind]!, {
        method: "POST",
        token,
        caller,
        body: { [key]: item.id },
      })
      return { status: "done", message: "Added to your dashboard.", href }
    }

    // Checkout pays the student's whole Testkart cart, so it must hold only this item.
    const cart = await api<{ items: CartItem[] }>("cart/items", { token })
    const others = cart.items.filter((c) => c[key] !== item.id)
    if (others.length && !clearCart) {
      return {
        status: "error",
        message:
          "Your cart has other items. Remove them to pay for this one on its own.",
        cartConflict: others.map((o) => o.title),
      }
    }
    for (const o of others) {
      await api("cart/remove", {
        method: "POST",
        token,
        body: { cartItemId: o.cartItemId },
      })
    }
    if (others.length === cart.items.length) {
      await api("cart/add", { method: "POST", token, body: { [key]: item.id } })
    }
    const res = await api("payment/payu/initiate", {
      method: "POST",
      token,
      caller,
      body: {},
    })
    return toPayment(res, kind, item)
  } catch (e) {
    if (
      e instanceof ApiError &&
      (e.status === 401 || /not authenticated|jwt/i.test(e.message))
    ) {
      await clearToken()
      redirect(`/login?next=/${kind}/${encodeURIComponent(slug)}`)
    }
    if (e instanceof ApiError && ALREADY_YOURS.test(e.message))
      return {
        status: "done",
        message: "This is already in your account.",
        href,
      }
    return { status: "error", message: message(e) }
  }
}

export async function logoutTeacher() {
  const token = await getToken("teacher")
  if (token) {
    await api("auth/logout", { method: "POST", token, body: {} }).catch(
      () => {}
    )
  }
  await clearToken("teacher")
  redirect("/dashboard/login")
}
