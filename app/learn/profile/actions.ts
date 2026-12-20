"use server"

import { refresh } from "next/cache"
import { redirect } from "next/navigation"
import { api, ApiError } from "@/lib/api"
import { isAuthError } from "@/lib/error-text"
import { getToken } from "@/lib/session"

export type NameState = { error?: string; saved?: boolean }

const SIGN_IN = "/login?next=/learn/profile"

export async function saveName(
  _: NameState,
  form: FormData
): Promise<NameState> {
  const displayName = String(form.get("name") ?? "").trim()
  if (displayName.length < 2 || displayName.length > 80)
    return { error: "Enter a name of 2 to 80 characters." }

  const token = await getToken()
  if (!token) redirect(SIGN_IN)
  try {
    await api("student/profile/update", {
      method: "POST",
      token,
      body: { displayName },
    })
  } catch (e) {
    if (e instanceof ApiError && isAuthError(e.status, e.message))
      redirect(SIGN_IN)
    return { error: e instanceof Error ? e.message : "Something went wrong" }
  }
  refresh()
  return { saved: true }
}
