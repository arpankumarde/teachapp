import "server-only"
import { redirect } from "next/navigation"
import { cache } from "react"
import { api, ApiError } from "@/lib/api"
import { getStoreProfile } from "@/lib/catalog"
import { isAuthError } from "@/lib/error-text"
import { getToken } from "@/lib/session"
import type { Purchase } from "./types"

// What the signed-in student owns on this store. Their Testkart account may hold
// other teachers' purchases, so every list is cut to this teacher's items.
// A list that cannot be loaded is null, so one failure does not take the page down.

export type EnrolledTest = {
  id: number
  title: string
  thumbnailUrl: string | null
  teacherId: number
  totalItems: number
  completedItems: number
  progressPercentage: number
  averageScore: number | null
}

export type EnrolledCourse = {
  id: number
  title: string
  thumbnailImageUrl: string | null
  completionPercentage: number | null
  totalLessons: number
}

export type EnrolledLiveTest = {
  id: number
  slug: string
  title: string
  thumbnailUrl: string | null
  startTime: string | null
  endTime: string
  status: "upcoming" | "live" | "ended" | "registration_closed" | "seats_full"
  hasAttempted: boolean
}

async function load<T>(path: string, page: string): Promise<T | null> {
  const signIn = `/login?next=${encodeURIComponent(page)}`
  const token = await getToken()
  if (!token) redirect(signIn)
  try {
    return await api<T>(path, { token })
  } catch (e) {
    if (e instanceof ApiError && isAuthError(e.status, e.message))
      redirect(signIn)
    console.error("[learn]", path, e instanceof Error ? e.message : e)
    return null
  }
}

// `page` is where the student returns to after signing in.
export const getTests = cache(async (page: string) => {
  const [profile, res] = await Promise.all([
    getStoreProfile(),
    load<{ enrolledTests: EnrolledTest[] }>("student/enrolled-tests", page),
  ])
  return (
    res?.enrolledTests.filter((t) => t.teacherId === profile.teacher.id) ?? null
  )
})

export const getCourses = cache(async (page: string) => {
  const [profile, res] = await Promise.all([
    getStoreProfile(),
    load<{ enrolledCourses: EnrolledCourse[] }>(
      "student/enrolled-courses",
      page
    ),
  ])
  const ids = new Set(profile.courses.map((c) => c.id))
  return res?.enrolledCourses.filter((c) => ids.has(c.id)) ?? null
})

export const getLiveTests = cache(async (page: string) => {
  const [profile, res] = await Promise.all([
    getStoreProfile(),
    load<{ enrolledLiveTests: EnrolledLiveTest[] }>(
      "student/enrolled-live-tests",
      page
    ),
  ])
  const ids = new Set(profile.liveTests.map((t) => t.id))
  return res?.enrolledLiveTests.filter((t) => ids.has(t.id)) ?? null
})

export const getNotes = cache(async (page: string) => {
  const [profile, res] = await Promise.all([
    getStoreProfile(),
    load<{ purchases: Purchase[] }>(
      "student/shop/purchases?page=1&limit=100",
      page
    ),
  ])
  const ids = new Set(profile.products.map((p) => p.id))
  return res?.purchases.filter((p) => ids.has(p.productId)) ?? null
})
