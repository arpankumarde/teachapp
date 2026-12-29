"use server"

import { refresh } from "next/cache"
import { redirect } from "next/navigation"
import { api, ApiError } from "@/lib/api"
import { nameProblem } from "@/lib/buyer-details"
import { getCaller } from "@/lib/caller"
import { signInPath } from "@/lib/checkout"
import { isAuthError } from "@/lib/error-text"
import {
  joinEventTest,
  loadRegistration,
  type Registration,
} from "@/lib/event-test"
import { eventPath, getEvent } from "@/lib/events"
import { clearToken, getToken } from "@/lib/session"
import { getStore } from "@/lib/store"

export type RegisterValues = { name: string; email: string; phone: string }

export type RegisterState = { error?: string; values?: RegisterValues }

const NOT_REGISTERED =
  "You could not be registered. Please try again in a few minutes."

// Testkart keeps the registration and has the last word on the seats and closing time. It takes
// the store from the signed call and the student from their session.
export async function registerForEvent(
  slug: string,
  _: RegisterState,
  form: FormData
): Promise<RegisterState> {
  const field = (name: string) => String(form.get(name) ?? "").trim()
  const values = {
    name: field("name"),
    email: field("email"),
    phone: field("phone"),
  }
  const refuse = (error: string): RegisterState => ({ error, values })

  const store = await getStore()
  if (!store) return refuse("This store is not available.")
  const token = await getToken()
  if (!token) redirect(signInPath(eventPath(slug)))

  const problem = nameProblem(values.name)
  if (problem) return refuse(problem)
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email))
    return refuse("Enter a valid email address.")
  if (values.phone.replace(/\D/g, "").length < 10)
    return refuse("Enter a valid mobile number.")

  const caller = await getCaller()
  if (!caller?.storeId) return refuse(NOT_REGISTERED)
  try {
    const event = await getEvent(store.id, slug)
    if (!event) return refuse("This event is no longer available.")
    const { joinUrl } = await api<Registration>("store/event/register", {
      method: "POST",
      body: { eventId: event.id, ...values },
      token,
      caller,
      timeoutMs: 15_000,
    })
    // They are registered whatever happens here; the page then offers the test on its own.
    await joinEventTest(joinUrl, store, token).catch((e) =>
      console.error("[events]", e instanceof Error ? e.message : e)
    )
  } catch (e) {
    if (e instanceof ApiError && isAuthError(e.status, e.message)) {
      await clearToken()
      redirect(signInPath(eventPath(slug)))
    }
    if (e instanceof ApiError && e.status < 500) return refuse(e.message)
    console.error("[events]", e instanceof Error ? e.message : e)
    return refuse(NOT_REGISTERED)
  }
  // The page then shows the registration in place of the form.
  refresh()
  return {}
}

// For a student who is registered but not in the event's live test, because joining it failed when
// they registered or the teacher added the test later.
export async function joinTest(slug: string): Promise<{ error?: string }> {
  const store = await getStore()
  if (!store) return { error: "This store is not available." }
  const token = await getToken()
  if (!token) redirect(signInPath(eventPath(slug)))
  try {
    const event = await getEvent(store.id, slug)
    if (!event) return { error: "This event is no longer available." }
    const { joinUrl } = await loadRegistration(event.id, token)
    await joinEventTest(joinUrl, store, token)
  } catch (e) {
    if (e instanceof ApiError && isAuthError(e.status, e.message)) {
      await clearToken()
      redirect(signInPath(eventPath(slug)))
    }
    console.error("[events]", e instanceof Error ? e.message : e)
    return {
      error:
        e instanceof ApiError && e.status < 500
          ? e.message
          : "You could not join the test. Please try again in a few minutes.",
    }
  }
  refresh()
  return {}
}
