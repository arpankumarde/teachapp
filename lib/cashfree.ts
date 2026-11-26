"use client"

// Cashfree checkout for 1:1 classes, run on this site. One-time payments (trial, a
// renewal paid by hand) open in Cashfree's popup and are verified here. Autopay setup
// for a package leaves the site, and Testkart sends the student back to testkart.in, so
// the package is remembered and verified when the student next opens their classes here.

export type CashfreeMode = "sandbox" | "production"

export type CheckoutSession = {
  orderId: number
  cashfreeOrderId: string
  paymentSessionId: string
  mode: CashfreeMode
}

type CashfreeResult = {
  error?: { message?: string }
  paymentDetails?: unknown
  redirect?: boolean
}

type CashfreeInstance = {
  checkout: (opts: {
    paymentSessionId: string
    redirectTarget: "_modal" | "_self"
  }) => Promise<CashfreeResult>
  subscriptionsCheckout: (opts: {
    subsSessionId: string
    redirectTarget: "_self"
  }) => Promise<CashfreeResult>
}

declare global {
  interface Window {
    Cashfree?: (opts: { mode: CashfreeMode }) => CashfreeInstance
  }
}

const SDK_URL = "https://sdk.cashfree.com/js/v3/cashfree.js"
let sdk: Promise<void> | null = null

function loadSdk() {
  if (window.Cashfree) return Promise.resolve()
  sdk ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement("script")
    s.src = SDK_URL
    s.async = true
    s.onload = () => resolve()
    s.onerror = () => {
      sdk = null
      reject(new Error("The payment window could not be loaded."))
    }
    document.head.appendChild(s)
  })
  return sdk
}

// Resolves once Cashfree reports the payment finished; rejects when it fails or is closed.
export async function payInPopup(session: CheckoutSession) {
  await loadSdk()
  const cashfree = window.Cashfree!({ mode: session.mode })
  const result = await cashfree.checkout({
    paymentSessionId: session.paymentSessionId,
    redirectTarget: "_modal",
  })
  if (result?.error) {
    throw new Error(result.error.message || "The payment was not completed.")
  }
  if (!result?.paymentDetails) throw new Error("The payment was not completed.")
}

export async function startAutopay(subsSessionId: string, mode: CashfreeMode) {
  await loadSdk()
  const cashfree = window.Cashfree!({ mode })
  const result = await cashfree.subscriptionsCheckout({
    subsSessionId,
    redirectTarget: "_self",
  })
  if (result?.error) {
    throw new Error(result.error.message || "Autopay could not start.")
  }
}

export type Pending =
  { kind: "order"; id: number } | { kind: "package"; id: string }

const KEY = "ta_live_pending"

export function rememberPending(p: Pending) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p))
  } catch {}
}

export function takePending(): Pending | null {
  try {
    const raw = localStorage.getItem(KEY)
    localStorage.removeItem(KEY)
    return raw ? (JSON.parse(raw) as Pending) : null
  } catch {
    return null
  }
}
