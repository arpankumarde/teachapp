"use server"

import { redirect } from "next/navigation"
import { api, ApiError } from "@/lib/api"
import { getCaller } from "@/lib/caller"
import { signInPath } from "@/lib/checkout"
import { isAuthError } from "@/lib/error-text"
import { formPaidPath, formPath, isFormId, type FormAnswer } from "@/lib/forms"
import { clearToken, getToken } from "@/lib/session"
import { getStore } from "@/lib/store"

export type FormState =
  | { status: "idle" }
  | { status: "error"; message: string }
  | { status: "sent" }
  | { status: "payu"; url: string; params: Record<string, string> }

const NOT_SENT =
  "Your answers could not be sent. Please try again in a few minutes."

// Testkart checks the answers against the questions. It takes the store and the visitor's address
// and device from the signed call, and the student who pays from their session.
export async function submitForm(
  // One key per opened form, so sending it again never makes a second response or payment.
  sent: { id: string; version: number; requestKey: string },
  _: FormState,
  form: FormData
): Promise<FormState> {
  const refuse = (message: string): FormState => ({ status: "error", message })
  // Hidden from people, so only a script fills it. It is told the answers went out.
  if (form.get("website")) return { status: "sent" }

  const { id, version, requestKey } = sent
  if (!isFormId(id)) return refuse("This form is not available.")
  const answers: Record<string, string | string[]> = {}
  for (const name of new Set(form.keys())) {
    const [, kind, field] = name.match(/^(one|many):([a-zA-Z0-9-]+)$/) ?? []
    if (!field) continue
    const values = form.getAll(name).map((v) => String(v).trim())
    if (kind === "many") answers[field] = values
    else if (values[0]) answers[field] = values[0]
  }

  const [store, caller, token] = await Promise.all([
    getStore(),
    getCaller(),
    getToken(),
  ])
  if (!store) return refuse("This store is not available.")
  if (!caller?.storeId) return refuse(NOT_SENT)

  let answer: FormAnswer
  try {
    answer = await api<FormAnswer>("forms/respond", {
      method: "POST",
      body: {
        action: "submit",
        id,
        version,
        requestKey,
        answers,
        consent: true,
        website: "",
      },
      token,
      caller,
      timeoutMs: 15_000,
    })
  } catch (e) {
    if (e instanceof ApiError && isAuthError(e.status, e.message)) {
      await clearToken()
      redirect(signInPath(formPath(id)))
    }
    if (e instanceof ApiError && e.status < 500) return refuse(e.message)
    console.error("[forms]", e instanceof Error ? e.message : e)
    return refuse(NOT_SENT)
  }

  // Sent again after its payment was settled, it answers with how that ended.
  if (answer.status === "free" || answer.status === "completed")
    return { status: "sent" }
  if (answer.status)
    return refuse(
      "The last payment was not completed. Reload the page and try again."
    )
  const { checkout, receipt } = answer
  if (!checkout || !receipt || !isFormId(receipt))
    return refuse("The payment page could not be opened. Please try again.")
  // PayU's hash does not cover the return addresses, so the student comes back to this store.
  const back = `${store.origin}${formPaidPath(id, receipt)}`
  return {
    status: "payu",
    url: checkout.url,
    params: { ...checkout.params, surl: back, furl: back },
  }
}
