import type { Metadata } from "next"
import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"
import { getStoreProfile, itemsOf } from "@/lib/catalog"
import { getUser } from "@/lib/session"
import { cn } from "@/lib/utils"
import {
  CardGrid,
  courseCard,
  liveCard,
  noteCard,
  testCard,
  type LearnCardProps,
} from "./_components/cards"
import { getCourses, getLiveTests, getNotes, getTests } from "./_lib/library"

export const metadata: Metadata = { title: "Dashboard" }

const PREVIEW = 3

const TONES = [
  "bg-accent text-accent-foreground",
  "bg-saving text-saving-foreground",
  "bg-sky text-sky-foreground",
  "bg-peach text-peach-foreground",
  "bg-accent text-accent-foreground",
]

function greeting() {
  const hour = Number(
    new Date().toLocaleString("en-US", {
      timeZone: "Asia/Kolkata",
      hour: "numeric",
      hourCycle: "h23",
    })
  )
  if (hour < 12) return "Good morning"
  return hour < 17 ? "Good afternoon" : "Good evening"
}

// New accounts carry a generated name such as User_123 until the student sets one.
function firstName(name: string | null | undefined) {
  if (!name || /^user[_ ]?\d+/i.test(name)) return null
  return name.trim().split(/\s+/)[0]
}

function unfinishedFirst<T>(rows: T[], percent: (row: T) => number) {
  return [...rows].sort(
    (a, b) => Number(percent(a) >= 100) - Number(percent(b) >= 100)
  )
}

function Panel({
  title,
  href,
  children,
}: {
  title: string
  href: string
  children: React.ReactNode
}) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-bold tracking-tight">{title}</h2>
        <Link
          href={href}
          className="rounded-sm text-sm font-semibold text-primary outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/40"
        >
          View all
        </Link>
      </div>
      {children}
    </section>
  )
}

export default async function LearnDashboard() {
  const [profile, user, tests, courses, live, notes] = await Promise.all([
    getStoreProfile(),
    getUser(),
    getTests("/learn"),
    getCourses("/learn"),
    getLiveTests("/learn"),
    getNotes("/learn"),
  ])

  // Sections this store does not sell stay hidden unless the student owns something there.
  const showTests = itemsOf(profile, "test").length > 0 || !!tests?.length
  const showCourses = itemsOf(profile, "course").length > 0 || !!courses?.length
  const showNotes = itemsOf(profile, "notes").length > 0 || !!notes?.length

  const testRows = tests && unfinishedFirst(tests, (t) => t.progressPercentage)
  const courseRows =
    courses &&
    unfinishedFirst(courses, (c) => Number(c.completionPercentage ?? 0))
  const activeLive = (live ?? []).filter((t) => t.status !== "ended")

  const scores = (tests ?? []).flatMap((t) => t.averageScore ?? [])
  const average = scores.length
    ? `${Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)}%`
    : "-"
  const count = (rows: unknown[] | null) => (rows ? String(rows.length) : "-")
  const stats = [
    ...(showTests
      ? [
          { label: "Test series", value: count(tests) },
          {
            label: "Tests done",
            value: tests
              ? String(tests.reduce((n, t) => n + t.completedItems, 0))
              : "-",
          },
          { label: "Average score", value: average },
        ]
      : []),
    ...(showCourses ? [{ label: "Courses", value: count(courses) }] : []),
    ...(showNotes ? [{ label: "Study notes", value: count(notes) }] : []),
  ]

  const cards = (rows: LearnCardProps[] | undefined) =>
    rows?.slice(0, PREVIEW) ?? null
  const next = [
    ...(testRows ?? []).map(testCard),
    ...(courseRows ?? []).map(courseCard),
  ].find((c) => (c.progress ?? 0) < 100)
  const name = firstName(user?.displayName)

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <p className="font-semibold text-primary">{greeting()}</p>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Welcome back{name && `, ${name}`}
        </h1>
        {next && <p className="text-foreground/80">Next up: {next.title}</p>}
        <div className="mt-2 flex flex-wrap gap-3">
          {next && (
            <Link href={next.href} className={buttonVariants()}>
              Continue learning
            </Link>
          )}
          <Link
            href="/"
            className={cn(
              buttonVariants({ variant: next ? "outline" : "default" })
            )}
          >
            Browse the store
          </Link>
        </div>
      </header>

      {stats.length > 0 && (
        <dl
          aria-label="Your progress"
          className="grid grid-cols-2 gap-3 md:grid-cols-[repeat(auto-fit,minmax(8.5rem,1fr))]"
        >
          {stats.map((s, i) => (
            <div
              key={s.label}
              className={cn(
                "flex flex-col-reverse gap-1 rounded-2xl p-4",
                TONES[i]
              )}
            >
              <dt className="text-sm font-medium">{s.label}</dt>
              <dd className="text-2xl font-bold tabular-nums">{s.value}</dd>
            </div>
          ))}
        </dl>
      )}

      {activeLive.length > 0 && (
        <Panel title="Live tests" href="/learn/live">
          <CardGrid
            cards={cards(activeLive.map(liveCard))}
            empty="No live tests yet"
            browse={{ href: "/live-tests", label: "Browse live tests" }}
          />
        </Panel>
      )}
      {showTests && (
        <Panel title="Test series" href="/learn/tests">
          <CardGrid
            cards={cards(testRows?.map(testCard))}
            empty="No test series yet"
            browse={{ href: "/test-series", label: "Browse test series" }}
          />
        </Panel>
      )}
      {showCourses && (
        <Panel title="Courses" href="/learn/courses">
          <CardGrid
            cards={cards(courseRows?.map(courseCard))}
            empty="No courses yet"
            browse={{ href: "/courses", label: "Browse courses" }}
          />
        </Panel>
      )}
      {showNotes && (
        <Panel title="Study notes" href="/learn/notes">
          <CardGrid
            cards={cards(notes?.map(noteCard))}
            empty="No study notes yet"
            browse={{ href: "/study-notes", label: "Browse study notes" }}
          />
        </Panel>
      )}
    </div>
  )
}
