"use client"

import { useParams, useRouter, useSearchParams } from "next/navigation"
import { useState } from "react"
import {
  Button,
  ErrorText,
  LinkButton,
  Loading,
  PageTitle,
  Section,
  Table,
  date,
  useAction,
} from "@/components/dash"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { qs, studentApi } from "@/lib/client"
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
  if (t.durationMinutes > 0)
    return `${t.durationMinutes} minutes for the whole test`
  return "No time limit"
}

function limitLabel(s: Instructions["subjects"][number]) {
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
  const t = info.testItem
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
      <PageTitle
        actions={
          <LinkButton href={seriesBackHref(scope, info.package.id, owned)}>
            Back to series
          </LinkButton>
        }
      >
        {t.title}
      </PageTitle>
      <p className="-mt-4 text-lg text-muted-foreground">
        {info.package.title}
      </p>

      {!info.access.hasAccess && (
        <ErrorText>You do not have access to this test.</ErrorText>
      )}

      <Section title="Instructions">
        <FactGrid
          tone="test"
          rows={[
            { label: "Questions", value: t.totalQuestions },
            { label: "Total marks", value: t.totalMarks },
            { label: "Correct answer", value: `+${t.positiveMarks}` },
            { label: "Wrong answer", value: `-${t.negativeMarks}` },
            { label: "Timing", value: timingLabel(t) },
            notYet && {
              label: "Opens",
              value: date(t.scheduledDate),
            },
          ]}
        />
        {t.description && (
          <p className="text-base whitespace-pre-line">{t.description}</p>
        )}
        <Table
          rows={info.subjects}
          rowKey={(s) => s.id}
          columns={[
            { label: "Subject", render: (s) => s.subjectName },
            { label: "Questions", render: (s) => s.questionCount },
            {
              label: "Time",
              render: (s) =>
                t.subjectWiseTiming && s.durationMinutes
                  ? `${s.durationMinutes} min`
                  : "-",
            },
            { label: "Attempt limit", render: limitLabel },
          ]}
        />
        <ul className="flex list-disc flex-col gap-1 ps-5 text-base">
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
      </Section>

      {info.previousAttempt.hasAttempted && (
        <Alert>
          <AlertTitle>
            You have taken this test {info.previousAttempt.attemptCount}{" "}
            {info.previousAttempt.attemptCount === 1 ? "time" : "times"}
          </AlertTitle>
          <AlertDescription className="flex flex-wrap items-center gap-2">
            {info.previousAttempt.lastAttempt?.score != null && (
              <Badge variant="secondary">
                Last score {info.previousAttempt.lastAttempt.score}
              </Badge>
            )}
            <LinkButton href={resultsHref(id)}>See last result</LinkButton>
          </AlertDescription>
        </Alert>
      )}

      <ErrorText>{action.error}</ErrorText>

      {saved ? (
        <Section title="You paused this test">
          <p className="text-sm">
            {saved.answeredCount} of {saved.totalQuestions} answered, saved{" "}
            {date(saved.savedAt)}.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button disabled={action.busy} onClick={resume}>
              Resume test
            </Button>
            <Button
              variant="outline"
              disabled={action.busy}
              onClick={() => setConfirmNew(true)}
            >
              Start a new test
            </Button>
          </div>
        </Section>
      ) : (
        <div>
          <Button
            size="lg"
            className="h-12 px-6 text-base"
            disabled={action.busy || !info.access.hasAccess || notYet}
            onClick={start}
          >
            {action.busy ? "Starting..." : "Start test"}
          </Button>
        </div>
      )}

      <TestLeaderboard testItemId={id} />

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
