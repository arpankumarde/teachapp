import type { Metadata } from "next"
import {
  CircleCheck,
  ClipboardCheck,
  NotebookText,
  PlayCircle,
  Target,
  type LucideIcon,
} from "lucide-react"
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
  CardThumb,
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
    <section className="flex flex-col gap-3 sm:gap-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold tracking-[-0.01em] sm:text-xl">
          {title}
        </h2>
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

type Stat = {
  tone: Tone
  icon: LucideIcon
  label: string
  value: string
  // Shown smaller after the value, as in 3 of 12.
  of?: string
}

function StatTile({ tone, icon: Icon, label, value, of }: Stat) {
  return (
    <div className="flex items-center gap-3 rounded-xl border bg-card p-3 sm:p-4">
      <span
        className={cn(
          "flex size-9 shrink-0 items-center justify-center rounded-lg sm:size-11",
          TONES[tone].paper,
          TONES[tone].ink
        )}
      >
        <Icon className="size-5" aria-hidden />
      </span>
      <div className="flex min-w-0 flex-col-reverse">
        <dt className="truncate text-xs text-muted-foreground sm:text-sm">
          {label}
        </dt>
        <dd className="text-xl leading-tight font-bold tabular-nums sm:text-2xl">
          {value}
          {of && (
            <span className="text-sm font-medium text-muted-foreground">
              {" "}
              of {of}
            </span>
          )}
        </dd>
      </div>
    </div>
  )
}

// The one thing to do next: the first unfinished series or course.
function NextUp({ card }: { card: LearnCardProps }) {
  return (
    <section
      aria-labelledby="next-up"
      className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-4 rounded-xl border bg-card p-4 sm:gap-x-5 lg:grid-cols-[auto_minmax(0,1fr)_auto] lg:gap-x-6"
    >
      <CardThumb card={card} className="w-28 rounded-lg sm:w-36 lg:w-48" />
      <div className="flex min-w-0 flex-col gap-1">
        <p className="text-sm font-medium text-muted-foreground">
          {card.progress ? "Continue learning" : "Up next"}
        </p>
        <h2
          id="next-up"
          className="line-clamp-3 text-base leading-snug font-bold sm:line-clamp-2 sm:text-lg"
        >
          {card.title}
        </h2>
        <NextProgress card={card} className="mt-2 max-sm:hidden" />
      </div>
      <NextProgress card={card} className="col-span-2 sm:hidden" />
      <Link
        href={card.href}
        className={cn(
          buttonVariants({ size: "lg" }),
          "col-span-2 px-6 sm:w-fit lg:col-span-1"
        )}
      >
        {card.progress ? "Continue" : "Start"}
      </Link>
    </section>
  )
}

function NextProgress({
  card,
  className,
}: {
  card: LearnCardProps
  className?: string
}) {
  return (
    <div className={cn("flex max-w-xl flex-col gap-2", className)}>
      <CardProgress card={card} />
      {card.meta && (
        <p className="text-sm text-muted-foreground">{card.meta}</p>
      )}
    </div>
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
    : "–"
  const count = (rows: unknown[] | null) => (rows ? String(rows.length) : "–")
  const total = (key: "completedItems" | "totalItems") =>
    tests ? String(tests.reduce((n, t) => n + t[key], 0)) : "–"
  const stats: Stat[] = []
  if (showTests)
    stats.push(
      {
        tone: "test",
        icon: ClipboardCheck,
        label: "Test series",
        value: count(tests),
      },
      {
        tone: "test",
        icon: CircleCheck,
        label: "Tests done",
        value: total("completedItems"),
        of: tests?.length ? total("totalItems") : undefined,
      },
      { tone: "test", icon: Target, label: "Average score", value: average }
    )
  if (showCourses)
    stats.push({
      tone: "course",
      icon: PlayCircle,
      label: "Courses",
      value: count(courses),
    })
  if (showNotes)
    stats.push({
      tone: "notes",
      icon: NotebookText,
      label: "Study notes",
      value: count(notes),
    })

  const cards = (rows: LearnCardProps[] | undefined) =>
    rows?.slice(0, PREVIEW) ?? null
  const next = [
    ...(testRows ?? []).map(testCard),
    ...(courseRows ?? []).map(courseCard),
  ].find((c) => !c.ended && (c.progress ?? 0) < 100)
  const name = firstName(user?.displayName)

  return (
    <div className="flex flex-col gap-6 sm:gap-8">
      <header className="flex flex-wrap items-center justify-between gap-4 sm:flex-nowrap">
        <h1 className="text-2xl leading-tight font-bold tracking-[-0.02em] lg:text-3xl">
          {greeting()}
          {name && `, ${name}`}
        </h1>
        <Link
          href="/"
          className={cn(
            buttonVariants({ variant: next ? "outline" : "default" }),
            // Phones have it in the menu, so it does not push the next test down.
            next && "max-sm:hidden"
          )}
        >
          Browse the store
        </Link>
      </header>

      {next && <NextUp card={next} />}

      {stats.length > 0 && (
        <dl
          aria-label="Your progress"
          className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-[repeat(auto-fit,minmax(11rem,1fr))] max-md:[&>:last-child:nth-child(odd)]:col-span-2"
        >
          {stats.map((s) => (
            <StatTile key={s.label} {...s} />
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
