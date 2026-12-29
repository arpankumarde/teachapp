import "server-only"
import { redirect } from "next/navigation"
import { cache } from "react"
import { api, ApiError } from "@/lib/api"
import { getStoreProfile } from "@/lib/catalog"
import { query } from "@/lib/catalog-cache"
import { hasDatabase } from "@/lib/db"
import type { Item, Kind } from "@/lib/product"
import { isAuthError } from "@/lib/error-text"
import { getToken } from "@/lib/session"
import type { Purchase } from "./types"

// What the signed-in student owns on this store. Their Testkart account may hold
// other teachers' purchases, so every list is cut to this teacher's items.
// A list that cannot be loaded is null, so one failure does not take the page down.

// When a time-limited purchase ends, and the product page that sells another period.
export type Owned = {
  slug: string
  accessExpiresAt: string | null
  storeHref: string | null
}

function onSale(kind: Kind, items: Item[], id: number) {
  const item = items.find((i) => i.id === id)
  return item ? `/${kind}/${encodeURIComponent(item.slug)}` : null
}

export type EnrolledTest = Owned & {
  id: number
  title: string
  thumbnailUrl: string | null
  teacherId: number
  totalItems: number
  completedItems: number
  progressPercentage: number
  averageScore: number | null
}

export type EnrolledCourse = Owned & {
  id: number
  title: string
  thumbnailImageUrl: string | null
  completionPercentage: number | null
  totalLessons: number
}

export type EnrolledLiveTest = {
  id: number
  mockTestId: number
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
    res?.enrolledTests
      .filter((t) => t.teacherId === profile.teacher.id)
      .map((t) => ({ ...t, storeHref: onSale("test", profile.tests, t.id) })) ??
    null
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
  return (
    res?.enrolledCourses
      .map((c) => ({
        ...c,
        storeHref: onSale("course", profile.courses, c.id),
      }))
      .filter((c) => c.storeHref) ?? null
  )
})

// Which of these papers are this teacher's, on sale or not. Null when that cannot be read.
async function papersOf(teacherId: number, ids: number[]) {
  if (!ids.length || !hasDatabase()) return null
  try {
    const { rows } = await query(
      "select id from mock_tests where teacher_id = $1 and id = any($2)",
      [teacherId, ids]
    )
    return new Set(rows.map((r) => Number(r.id)))
  } catch (e) {
    console.error("[learn]", e instanceof Error ? e.message : e)
    return null
  }
}

export const getLiveTests = cache(async (page: string) => {
  const [profile, res] = await Promise.all([
    getStoreProfile(),
    load<{ enrolledLiveTests: EnrolledLiveTest[] }>(
      "student/enrolled-live-tests",
      page
    ),
  ])
  if (!res) return null
  // A test leaves the store when the teacher unlists it, but whoever joined it keeps it.
  const papers = await papersOf(
    profile.teacher.id,
    res.enrolledLiveTests.map((t) => t.mockTestId)
  )
  const onSaleIds = new Set(profile.liveTests.map((t) => t.id))
  return res.enrolledLiveTests.filter((t) =>
    papers ? papers.has(t.mockTestId) : onSaleIds.has(t.id)
  )
})

export const getNotes = cache(async (page: string) => {
  const [profile, res] = await Promise.all([
    getStoreProfile(),
    load<{ purchases: Purchase[] }>(
      "student/shop/purchases?page=1&limit=100",
      page
    ),
  ])
  return (
    res?.purchases
      .map((p) => ({
        ...p,
        storeHref: onSale("notes", profile.products, p.productId),
      }))
      .filter((p) => p.storeHref) ?? null
  )
})
