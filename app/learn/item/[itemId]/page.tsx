"use client"

import { ChevronDown, ChevronLeft } from "lucide-react"
import Link from "next/link"
import { useParams, useRouter, useSearchParams } from "next/navigation"
import { useId, useState } from "react"
import {
  Button,
  ErrorText,
  LinkButton,
  Loading,
  PageTitle,
  Table,
  date,
  useAction,
  type Column,
} from "@/components/dash"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { qs, studentApi } from "@/lib/client"
import { cn } from "@/lib/utils"
import { FactGrid } from "../../_components/facts"
import { TestLeaderboard } from "../../_components/leaderboard"
import { attemptHref, resultsHref } from "../../_lib/attempt"
import { useScope } from "../../_lib/scope"
import { hasSeries, seriesBackHref, storeSeriesHref } from "../../_lib/series"
import { useGuard, useStudentLoad } from "../../_lib/student"

type TestInfo = {
  id: number
  title: string
  description: string | null
  durationMinutes: number
  totalQuestions: number
  totalMarks: number
  positiveMarks: number
  negativeMarks: number
  subjectWiseTiming: boolean
  questionWiseTiming: boolean
  scheduledDate: string | null
}

type Instructions = {
  testItem: TestInfo
  package: { id: number; title: string }
  subjects: {
    id: number
    subjectName: string
    durationMinutes: number | null
    questionCount: number
    maxAttemptsAllowed: number | null
    sections: {
      id: number
      sectionName: string
      maxAttemptsAllowed: number | null
      questionCount: number
    }[]
  }[]
  access: { hasAccess: boolean; isFree: boolean }
  previousAttempt: {
    hasAttempted: boolean
    attemptCount: number
    lastAttempt: { score: number | null } | null
  }
}

type Subject = Instructions["subjects"][number]

type Saved = {
  attemptId: number
  savedAt: string
  answeredCount: number
  totalQuestions: number
}

type Started = { attemptId: number; startedAt: string }

function timingLabel(t: TestInfo) {
  if (t.questionWiseTiming) return "Each question has its own timer"
  if (t.subjectWiseTiming) return "Each subject has its own timer"
  if (t.durationMinutes > 0) return `${t.durationMinutes} minutes`
  return "No time limit"
}

function limitLabel(s: Subject) {
  const sections = s.sections
    .filter((x) => x.maxAttemptsAllowed != null)
    .map(
      (x) => `${x.sectionName}: ${x.maxAttemptsAllowed} of ${x.questionCount}`
    )
  if (sections.length) return sections.join(", ")
  return s.maxAttemptsAllowed != null
    ? `${s.maxAttemptsAllowed} of ${s.questionCount}`
    : "-"
}

// Folded away on phones, where it would push the leaderboard far down. Always open from md up.
function InstructionsCard({ info }: { info: Instructions }) {
  const [open, setOpen] = useState(false)
  const contentId = useId()
  const { testItem: t, subjects } = info

  // Columns that would be empty for every subject are left out.
  const columns: Column<Subject>[] = [
    { label: "Subject", render: (s) => s.subjectName },
    { label: "Questions", render: (s) => s.questionCount },
  ]
  if (t.subjectWiseTiming && subjects.some((s) => s.durationMinutes))
    columns.push({
      label: "Time",
      render: (s) => (s.durationMinutes ? `${s.durationMinutes} min` : "-"),
    })
  if (subjects.some((s) => limitLabel(s) !== "-"))
    columns.push({ label: "Attempt", render: limitLabel })

  return (
    <Card>
      <CardHeader className="max-md:hidden">
        <CardTitle>Instructions</CardTitle>
      </CardHeader>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={contentId}
        onClick={() => setOpen((o) => !o)}
        className="-my-(--card-spacing) flex items-center justify-between gap-4 rounded-4xl p-(--card-spacing) text-start outline-none focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:ring-inset md:hidden"
      >
        <span>
          <span className="block font-heading text-base font-bold">
            Instructions
          </span>
          <span className="block text-sm text-muted-foreground">
            Subjects and test rules
          </span>
        </span>
        <ChevronDown
          className={cn(
            "size-5 shrink-0 text-muted-foreground transition-transform motion-reduce:transition-none",
            open && "rotate-180"
          )}
          aria-hidden
        />
      </button>
      <CardContent
        id={contentId}
        className={cn("flex flex-col gap-4", !open && "max-md:hidden")}
      >
        {t.description && (
          <p className="text-sm whitespace-pre-line sm:text-base">
            {t.description}
          </p>
        )}
        {subjects.length > 0 && (
          <Table rows={subjects} rowKey={(s) => s.id} columns={columns} />
        )}
        <ul className="flex list-disc flex-col gap-1 ps-5 text-sm sm:text-base">
          <li>The test is submitted automatically when the time runs out.</li>
          <li>
            Your answers are saved as you go, so you can pause and resume later.
          </li>
          {t.subjectWiseTiming && (
            <li>Once a subject ends you cannot go back to it.</li>
          )}
          {t.questionWiseTiming && (
            <li>You cannot go back to a question after moving on.</li>
          )}
        </ul>
      </CardContent>
    </Card>
  )
}

export default function TestItemPage() {
  const { itemId } = useParams<{ itemId: string }>()
  const id = Number(itemId)
  const fromSeries = Number(useSearchParams().get("series"))
  const scope = useScope()
  const router = useRouter()
  const guard = useGuard()
  const action = useAction()
  const [confirmNew, setConfirmNew] = useState(false)

  const { data, error, loading, setData } = useStudentLoad(async () => {
    const [info, saved] = await Promise.all([
      studentApi<Instructions>(
        `student/test-item/instructions${qs({ testItemId: id })}`
      ),
      studentApi<{ attempt: Saved | null }>(
        `student/test-item/saved-attempt${qs({ testItemId: id })}`
      ).catch(() => ({ attempt: null })),
    ])
    const { access, package: pkg } = info
    const owned =
      fromSeries === pkg.id || (access.hasAccess && !access.isFree)
        ? true
        : await hasSeries(pkg.id)
    return { info, saved: saved.attempt, owned }
  }, [id])

  if (loading) return <Loading />
  if (error || !data) return <ErrorText>{error ?? "Test not found"}</ErrorText>

  const { info, saved, owned } = data
  const { testItem: t, previousAttempt: previous } = info
  const storeHref = storeSeriesHref(scope, info.package.id)
  // Free tests open for any student, so another teacher's could be reached by its number.
  if (owned === false && !storeHref)
    return <ErrorText>This test is not available here.</ErrorText>
  const notYet = Boolean(
    t.scheduledDate && new Date(t.scheduledDate) > new Date()
  )

  function open(res: Started) {
    router.push(
      attemptHref(res.attemptId, { item: id, started: res.startedAt })
    )
  }

  async function start() {
    const res = await action.run(() =>
      guard(() =>
        studentApi<Started>("student/test-item/start-attempt", {
          testItemId: id,
        })
      )
    )
    if (res) open(res)
  }

  async function resume() {
    if (!saved) return
    const res = await action.run(() =>
      guard(() =>
        studentApi<Started>("student/test-item/resume-attempt", {
          attemptId: saved.attemptId,
        })
      )
    )
    if (res) open(res)
  }

  async function startNew() {
    if (!saved) return
    setConfirmNew(false)
    const ok = await action.run(() =>
      guard(() =>
        studentApi("student/test-item/discard-attempt", {
          attemptId: saved.attemptId,
        })
      )
    )
    if (ok === null) return
    setData((d) => (d ? { ...d, saved: null } : d))
    await start()
  }

  return (
    <div className="flex flex-col gap-4">
      <Link
        href={seriesBackHref(scope, info.package.id, owned)}
        className="-mb-2 flex w-fit items-center gap-1 rounded-sm text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/40"
      >
        <ChevronLeft className="size-4" aria-hidden />
        Back to series
      </Link>
      <PageTitle note={info.package.title}>{t.title}</PageTitle>

      {/* The start card comes first on small screens and sits on the right on wide ones. */}
      <div className="-mt-2 grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_21rem] xl:items-start xl:gap-6">
        <Card className="xl:sticky xl:top-8 xl:col-start-2 xl:row-start-1">
          <CardContent className="flex flex-col gap-4">
            <FactGrid
              tone="test"
              className="xl:grid-cols-2"
              rows={[
                { label: "Questions", value: t.totalQuestions },
                { label: "Total marks", value: t.totalMarks },
                { label: "Correct answer", value: `+${t.positiveMarks}` },
                { label: "Wrong answer", value: `-${t.negativeMarks}` },
                { label: "Timing", value: timingLabel(t) },
                notYet && { label: "Opens", value: date(t.scheduledDate) },
              ]}
            />

            {!info.access.hasAccess && (
              <ErrorText>You do not have access to this test.</ErrorText>
            )}
            <ErrorText>{action.error}</ErrorText>

            {saved && (
              <div>
                <h2 className="text-base font-bold">You paused this test</h2>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  {saved.answeredCount} of {saved.totalQuestions} answered,
                  saved {date(saved.savedAt)}
                </p>
              </div>
            )}
            <div className="flex flex-col gap-2.5 sm:flex-row xl:flex-col">
              {saved ? (
                <>
                  <Button
                    size="lg"
                    className="h-11 px-6 text-base"
                    disabled={action.busy}
                    onClick={resume}
                  >
                    Resume test
                  </Button>
                  <Button
                    variant="outline"
                    size="lg"
                    className="h-11 px-6"
                    disabled={action.busy}
                    onClick={() => setConfirmNew(true)}
                  >
                    Start a new test
                  </Button>
                </>
              ) : (
                <Button
                  size="lg"
                  className="h-11 px-6 text-base"
                  disabled={action.busy || !info.access.hasAccess || notYet}
                  onClick={start}
                >
                  {action.busy ? "Starting..." : "Start test"}
                </Button>
              )}
            </div>

            {previous.hasAttempted && (
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t pt-4">
                <p className="text-sm text-muted-foreground">
                  Taken {previous.attemptCount}{" "}
                  {previous.attemptCount === 1 ? "time" : "times"}
                  {previous.lastAttempt?.score != null && (
                    <span className="font-medium text-foreground">
                      , last score {previous.lastAttempt.score}
                    </span>
                  )}
                </p>
                <LinkButton href={resultsHref(id)}>See last result</LinkButton>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex min-w-0 flex-col gap-4 xl:col-start-1 xl:row-start-1 xl:gap-6">
          <InstructionsCard info={info} />
          <TestLeaderboard testItemId={id} />
        </div>
      </div>

      <AlertDialog open={confirmNew} onOpenChange={setConfirmNew}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Start a new test?</AlertDialogTitle>
            <AlertDialogDescription>
              Your paused test and its answers will be deleted and a fresh
              attempt will begin.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <Button variant="destructive" onClick={startNew}>
              Start new
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
