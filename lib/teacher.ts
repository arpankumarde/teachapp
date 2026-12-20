import { notFound, redirect } from "next/navigation"
import { flags } from "./flags"
import { getToken, getUser, type SessionUser } from "./session"
import { getStore } from "./store"

export type Teacher = SessionUser & { token: string }

// The dashboard belongs to the store's teacher: any other account is turned away.
// The store name is separate from the profile slug, so the check is against the
// teacher the store resolved to, never the host.
export async function getTeacher(): Promise<Teacher | null> {
  if (!flags.teacherDashboard) return null
  const [user, token, store] = await Promise.all([
    getUser("teacher"),
    getToken("teacher"),
    getStore(),
  ])
  if (!user || !token || !store || user.role !== "teacher") return null
  if (user.slug !== store.teacherSlug) return null
  return { ...user, token }
}

export async function requireTeacher(): Promise<Teacher> {
  if (!flags.teacherDashboard) notFound()
  const teacher = await getTeacher()
  if (!teacher) redirect("/dashboard/login")
  return teacher
}
