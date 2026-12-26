import type { Metadata } from "next"
import Link from "next/link"
import { TONES, type Tone } from "@/components/site/tone"
import { buttonVariants } from "@/components/ui/button"
import { getStoreProfile, itemsOf } from "@/lib/catalog"
import { hasEnded } from "@/lib/plans"
import { getUser } from "@/lib/session"
import { cn } from "@/lib/utils"
import {
  CardGrid,
  CardProgress,
  courseCard,
  liveCard,
  noteCard,
  testCard,
  type LearnCardProps,
} from "./_components/cards"
import { getCourses, getLiveTests, getNotes, getTests } from "./_lib/library"

export const metadata: Metadata = { title: "Dashboard" }

const PREVIEW = 3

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

// Then finished ones, then those whose access has ended.
function unfinishedFirst<T extends { accessExpiresAt: string | null }>(
  rows: T[],
  percent: (row: T) => number
) {
  const rank = (row: T) =>
    hasEnded(row.accessExpiresAt) ? 2 : Number(percent(row) >= 100)
  return [...rows].sort((a, b) => rank(a) - rank(b))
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
        <h2 className="text-2xl font-bold tracking-[-0.01em]">{title}</h2>
        <Link
          href={href}
          className="rounded-sm text-base font-semibold text-primary outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/40"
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
  const stats: { tone: Tone; label: string; value: string }[] = []
  if (showTests)
    stats.push(
      { tone: "test", label: "Test series", value: count(tests) },
      {
        tone: "test",
        label: "Tests done",
        value: tests
          ? String(tests.reduce((n, t) => n + t.completedItems, 0))
          : "-",
      },
      { tone: "test", label: "Average score", value: average }
    )
  if (showCourses)
    stats.push({ tone: "course", label: "Courses", value: count(courses) })
  if (showNotes)
    stats.push({ tone: "notes", label: "Study notes", value: count(notes) })

  const cards = (rows: LearnCardProps[] | undefined) =>
    rows?.slice(0, PREVIEW) ?? null
  const next = [
    ...(testRows ?? []).map(testCard),
    ...(courseRows ?? []).map(courseCard),
  ].find((c) => !c.ended && (c.progress ?? 0) < 100)
  const name = firstName(user?.displayName)

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[clamp(2rem,4.5vw,3rem)] leading-[1.05] font-bold tracking-[-0.02em]">
          {greeting()}
          {name && `, ${name}`}
        </h1>
        <Link
          href="/"
          className={buttonVariants({
            variant: next ? "outline" : "default",
            size: "lg",
          })}
        >
          Browse the store
        </Link>
      </header>

      {next && (
        <section
          aria-labelledby="next-up"
          className={cn(
            "flex flex-col gap-5 rounded-lg p-5 sm:p-6",
            TONES[next.kind].paper
          )}
        >
          <div>
            <h2
              id="next-up"
              className="text-2xl leading-tight font-bold tracking-[-0.01em] text-balance"
            >
              {next.title}
            </h2>
            {next.meta && <p className="mt-1 text-lg">{next.meta}</p>}
          </div>
          <CardProgress card={next} />
          <Link
            href={next.href}
            className={cn(
              buttonVariants({ size: "lg" }),
              "h-12 w-fit px-6 text-base"
            )}
          >
            {next.progress ? "Continue" : "Start"}
          </Link>
        </section>
      )}

      {stats.length > 0 && (
        <dl
          aria-label="Your progress"
          className="grid grid-cols-2 gap-3 md:grid-cols-[repeat(auto-fit,minmax(8.5rem,1fr))]"
        >
          {stats.map((s) => (
            <div
              key={s.label}
              className={cn(
                "flex flex-col-reverse rounded-lg px-4 py-3",
                TONES[s.tone].paper,
                TONES[s.tone].ink
              )}
            >
              <dt className="text-base font-medium">{s.label}</dt>
              <dd className="text-3xl leading-tight font-bold tabular-nums">
                {s.value}
              </dd>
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
