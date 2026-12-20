import { cookies } from "next/headers"
import { api } from "./api"

// Students and teachers get separate cookies, so a teacher using the dashboard
// on the storefront host is never treated as a student there.
export type Audience = "student" | "teacher"

const COOKIE: Record<Audience, string> = {
  student: "ta_session",
  teacher: "ta_teacher",
}

export type SessionUser = {
  id: number
  displayName?: string | null
  email?: string | null
  mobileNumber?: string | null
  role?: "admin" | "teacher" | "student"
  slug?: string | null
  academyName?: string | null
  teacherRole?: "owner" | "manager"
}

export async function getToken(audience: Audience = "student") {
  return (await cookies()).get(COOKIE[audience])?.value ?? null
}

export async function setToken(token: string, audience: Audience = "student") {
  ;(await cookies()).set(COOKIE[audience], token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  })
}

export async function clearToken(audience: Audience = "student") {
  ;(await cookies()).delete(COOKIE[audience])
}

export async function getUser(
  audience: Audience = "student"
): Promise<SessionUser | null> {
  const token = await getToken(audience)
  if (!token) return null
  try {
    const res = await api<{ user?: SessionUser }>("auth/session", { token })
    return res.user ?? null
  } catch {
    return null
  }
}

export function safeNext(raw: unknown, fallback: string) {
  return typeof raw === "string" && raw.startsWith("/") && !raw.startsWith("//")
    ? raw
    : fallback
}
