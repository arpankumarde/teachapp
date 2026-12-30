"use server"

import { redirect } from "next/navigation"
import { api, ApiError } from "@/lib/api"
import { getCaller } from "@/lib/caller"
import {
  effectivePrice,
  getStoreItem,
  KINDS,
  learnHref,
  type Kind,
} from "@/lib/catalog"
import { checkoutPath, signInPath } from "@/lib/checkout"
import { isAuthError } from "@/lib/error-text"
import { flags } from "@/lib/flags"
import { clearToken, getToken, safeNext, setToken } from "@/lib/session"

export type ClaimState =
  | { status: "idle" }
  | { status: "error"; message: string }
  | { status: "done"; message: string; href: string }

export type OtpMethod = "mobile" | "email"

export type OtpState = {
  // "done" only for a form that asked to stay on its page.
  step: "start" | "otp" | "done"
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
      body: { [OTP[method].field]: identifier },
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
  if (form.get("stay")) return { step: "done", method, identifier }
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

const FREE_ENDPOINT: Record<Kind, { path: string; id: string }> = {
  test: { path: "tests/enroll-free", id: "mockTestId" },
  course: { path: "courses/enroll-free", id: "courseId" },
  notes: { path: "shop/enroll-free", id: "digitalProductId" },
  live: { path: "live-tests/enroll", id: "liveTestId" },
  bundle: { path: "bundles/purchase", id: "bundleId" },
}

// How Testkart refuses an item the student already has.
const ALREADY_YOURS =
  /^you (are already enrolled in|have already downloaded|already have) this/i

// Paid items go through app/checkout/actions.ts instead.
export async function claimFree(
  _: ClaimState,
  form: FormData
): Promise<ClaimState> {
  const kind = String(form.get("kind")) as Kind
  const slug = String(form.get("slug"))
  if (!KINDS.includes(kind)) return { status: "error", message: "Unknown item" }

  const productPath = `/${kind}/${encodeURIComponent(slug)}`
  const token = await getToken()
  if (!token) redirect(signInPath(productPath))

  const { item } = await getStoreItem(kind, slug)
  if (effectivePrice(item) > 0) redirect(checkoutPath({ kind, slug }))
  const href = learnHref(kind, item)

  try {
    const free = FREE_ENDPOINT[kind]
    const res = await api<{ hash?: string; cashfree?: unknown } | null>(
      free.path,
      {
        method: "POST",
        token,
        // Orders record the address and device they come from.
        caller: await getCaller(),
        body: { [free.id]: item.id },
      }
    )
    // A bundle that stopped being free since this page was cached answers with a payment.
    if (res?.hash || res?.cashfree)
      return {
        status: "error",
        message: "The price has changed. Reload the page and try again.",
      }
    return {
      status: "done",
      message:
        kind === "live"
          ? "You are registered for this live test."
          : "Added to your dashboard.",
      href,
    }
  } catch (e) {
    if (e instanceof ApiError && isAuthError(e.status, e.message)) {
      await clearToken()
      redirect(signInPath(productPath))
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
