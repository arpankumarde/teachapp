"use server"

import { api, ApiError } from "@/lib/api"
import { getCaller } from "@/lib/caller"

export type MessageValues = {
  name: string
  email: string
  phone: string
  message: string
}

export type MessageState = {
  status: "idle" | "sent" | "error"
  error?: string
  values?: MessageValues
}

const NOT_SENT =
  "Your message could not be sent. Please try again in a few minutes."

// Testkart emails the teacher and limits how many messages one address can send. It takes
// the store and the visitor's address from the signed call, so an unsigned one is no use.
export async function sendMessage(
  _: MessageState,
  form: FormData
): Promise<MessageState> {
  const field = (name: string) => String(form.get(name) ?? "").trim()
  const values = {
    name: field("name"),
    email: field("email"),
    phone: field("phone"),
    message: field("message"),
  }
  // Hidden from people, so only a script fills it. It is told the message went out.
  if (field("company")) return { status: "sent" }

  const refuse = (error: string): MessageState => ({
    status: "error",
    error,
    values,
  })
  if (!values.name) return refuse("Enter your name.")
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email))
    return refuse("Enter a valid email address.")
  if (values.message.length < 10)
    return refuse("Write a little more, at least 10 characters.")

  const caller = await getCaller()
  if (!caller?.storeId) return refuse(NOT_SENT)
  try {
    await api("teachapp/message", {
      method: "POST",
      body: values,
      caller,
      timeoutMs: 15_000,
    })
    return { status: "sent" }
  } catch (e) {
    if (e instanceof ApiError && e.status < 500 && e.status !== 403)
      return refuse(e.message)
    console.error("[contact]", e instanceof Error ? e.message : e)
    return refuse(NOT_SENT)
  }
}
