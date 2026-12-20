"use server"

import { redirect } from "next/navigation"
import { api, ApiError } from "@/lib/api"
import { getCaller } from "@/lib/caller"
import { effectivePrice, getStoreItem, KINDS, type Kind } from "@/lib/catalog"
import { flags } from "@/lib/flags"
import { clearToken, getToken, safeNext, setToken } from "@/lib/session"

export type PayuFields = Record<string, string> & { payuUrl: string }

export type BuyState =
  | { status: "idle" }
  | { status: "error"; message: string; cartConflict?: string[] }
  | { status: "done"; message: string }
  | { status: "pay"; payu: PayuFields }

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
    safeNext(
      form.get("next"),
      audience === "teacher" ? "/dashboard" : "/learn"
    )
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

export async function buy(_: BuyState, form: FormData): Promise<BuyState> {
  const kind = String(form.get("kind")) as Kind
  const slug = String(form.get("slug"))
  const clearCart = form.get("clearCart") === "1"
  if (!KINDS.includes(kind)) return { status: "error", message: "Unknown item" }

  const token = await getToken()
  if (!token) redirect(`/login?next=/${kind}/${encodeURIComponent(slug)}`)

  const { item } = await getStoreItem(kind, slug)
  const free = effectivePrice(item) === 0

  try {
    if (kind === "live") {
      if (free) {
        await api("live-tests/enroll", {
          method: "POST",
          token,
          body: { liveTestId: item.id },
        })
        return {
          status: "done",
          message: "You are registered for this live test.",
        }
      }
      const payu = await api<PayuFields>("live-tests/purchase", {
        method: "POST",
        token,
        body: { liveTestId: item.id },
      })
      return { status: "pay", payu }
    }

    if (kind === "bundle") {
      const res = await api<
        { isFree?: boolean; paymentData?: PayuFields } & Partial<PayuFields>
      >("bundles/purchase", {
        method: "POST",
        token,
        body: { bundleId: item.id },
      })
      if (res.isFree)
        return { status: "done", message: "Bundle added to your dashboard." }
      return { status: "pay", payu: (res.paymentData ?? res) as PayuFields }
    }

    const key = CART_KEY[kind]!
    if (free) {
      await api(FREE_ENDPOINT[kind]!, {
        method: "POST",
        token,
        body: { [key]: item.id },
      })
      return { status: "done", message: "Added to your dashboard." }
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
    const payu = await api<PayuFields>("payment/payu/initiate", {
      method: "POST",
      token,
      body: {},
    })
    return { status: "pay", payu }
  } catch (e) {
    if (
      e instanceof ApiError &&
      (e.status === 401 || /not authenticated|jwt/i.test(e.message))
    ) {
      await clearToken()
      redirect(`/login?next=/${kind}/${encodeURIComponent(slug)}`)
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
