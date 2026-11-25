import { redirect } from "next/navigation"
import { getToken, getUser, type SessionUser } from "./session"
import { getTenantSlug } from "./tenant"

export type Teacher = SessionUser & { token: string }

// The dashboard belongs to the site's teacher: any other account is turned away.
export async function getTeacher(): Promise<Teacher | null> {
  const [user, token, tenant] = await Promise.all([
    getUser("teacher"),
    getToken("teacher"),
    getTenantSlug(),
  ])
  if (!user || !token || user.role !== "teacher") return null
  if (tenant && user.slug !== tenant) return null
  return { ...user, token }
}

export async function requireTeacher(): Promise<Teacher> {
  const teacher = await getTeacher()
  if (!teacher) redirect("/dashboard/login")
  return teacher
}
