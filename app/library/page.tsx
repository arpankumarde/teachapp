import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"
import {
  LibraryList,
  type LibraryRow,
} from "@/app/learn/_components/library-list"
import { CONTAINER } from "@/components/site/shell"
import { buttonVariants } from "@/components/ui/button"
import { api } from "@/lib/api"
import { getStoreProfile } from "@/lib/catalog"
import { getToken } from "@/lib/session"
import { cn } from "@/lib/utils"

const MORE = [
  { href: "/learn/notes", label: "Study notes" },
  { href: "/learn/bundles", label: "Bundles" },
  { href: "/learn/orders", label: "Orders" },
]

export const metadata: Metadata = {
  title: "My library",
  robots: { index: false, follow: false },
}

export default async function LibraryPage() {
  const token = await getToken()
  if (!token) redirect("/login?next=/library")

  const profile = await getStoreProfile()
  const courseIds = new Set(profile.courses.map((c) => c.id))
  const productIds = new Set(profile.products.map((p) => p.id))

  const [courses, tests, notes, live] = await Promise.all([
    api<{
      enrolledCourses: {
        id: number
        title: string
        completionPercentage: number | null
      }[]
    }>("student/enrolled-courses", { token }).catch(() => ({
      enrolledCourses: [],
    })),
    api<{
      enrolledTests: {
        id: number
        title: string
        teacherId: number
        progressPercentage: number
      }[]
    }>("student/enrolled-tests?page=1&limit=100", { token }).catch(() => ({
      enrolledTests: [],
    })),
    api<{
      purchases: { purchaseId: number; productId: number; title: string }[]
    }>("student/shop/purchases?page=1&limit=100", { token }).catch(() => ({
      purchases: [],
    })),
    Promise.all(
      profile.liveTests.slice(0, 20).map((t) =>
        api<{ isEnrolled: boolean; hasAttempted: boolean }>(
          `live-tests/details?slug=${encodeURIComponent(t.slug)}`,
          { token }
        )
          .then((d) => ({ ...t, ...d }))
          .catch(() => null)
      )
    ),
  ])

  // Only this teacher's items: the student's Testkart account may hold other teachers' purchases.
  const rows: LibraryRow[] = [
    ...courses.enrolledCourses
      .filter((c) => courseIds.has(c.id))
      .map((c) => ({
        key: `c${c.id}`,
        title: c.title,
        kind: "Course",
        detail: `${Math.round(Number(c.completionPercentage ?? 0))}% done`,
        href: `/learn/course/${c.id}`,
      })),
    ...tests.enrolledTests
      .filter((t) => t.teacherId === profile.teacher.id)
      .map((t) => ({
        key: `t${t.id}`,
        title: t.title,
        kind: "Test series",
        detail: `${Math.round(t.progressPercentage)}% done`,
        href: `/learn/test/${t.id}`,
      })),
    ...live.flatMap((t) =>
      t?.isEnrolled
        ? [
            {
              key: `l${t.id}`,
              title: t.title,
              kind: "Live test",
              detail: t.hasAttempted ? "Attempted" : undefined,
              href: `/learn/live/${encodeURIComponent(t.slug)}`,
            },
          ]
        : []
    ),
    ...notes.purchases
      .filter((p) => productIds.has(p.productId))
      .map((p) => ({
        key: `n${p.purchaseId}`,
        title: p.title,
        kind: "Study notes",
        href: `/learn/notes/${p.productId}`,
      })),
  ]

  return (
    <div className={cn(CONTAINER, "flex flex-col gap-6 pt-10")}>
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="me-auto text-3xl font-bold tracking-tight">
          My library
        </h1>
        {MORE.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            {l.label}
          </Link>
        ))}
      </div>
      <LibraryList rows={rows} />
    </div>
  )
}
