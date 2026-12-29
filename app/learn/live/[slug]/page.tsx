"use client"

import { useParams, useRouter } from "next/navigation"
import {
  Button,
  ErrorText,
  LinkButton,
  Loading,
  PageTitle,
  Section,
  Table,
  date,
  money,
  useAction,
} from "@/components/dash"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { qs, studentApi } from "@/lib/client"
import { FactGrid } from "../../_components/facts"
import { attemptHref, resultsHref } from "../../_lib/attempt"
import { useGuard, useStudentLoad } from "../../_lib/student"

type LiveDetails = {
  id: number
  title: string
  description: string | null
  // Null when it opened as soon as it was published.
  startTime: string | null
  endTime: string
  hasPrizes: boolean
  totalPrizePool: number
  isEnrolled: boolean
  // True from the moment a paper is opened, not only once it is handed in.
  hasAttempted: boolean
  slug: string
  mockTestDetails: {
    durationMinutes: number
    totalQuestions: number
    firstTestItemId: number
  }
}

type LeaderboardEntry = {
  rank: number
  studentName: string
  score: number
  timeTaken: number
}

type Leaderboard = {
  leaderboard: LeaderboardEntry[]
  currentUserRank: LeaderboardEntry | null
  testStatus: "not_started" | "ongoing" | "completed"
}

type Saved = { attemptId: number; startedAt: string | null } | null

const STATUS_LABEL: Record<Leaderboard["testStatus"], string> = {
  not_started: "Not started",
  ongoing: "Live now",
  completed: "Completed",
}

export default function LiveTestPage() {
  const { slug } = useParams<{ slug: string }>()
  const router = useRouter()
  const guard = useGuard()
  const action = useAction()

  const { data, error, loading } = useStudentLoad(async () => {
    const details = await studentApi<LiveDetails>(
      `live-tests/details${qs({ slug })}`
    )
    const itemId = details.mockTestDetails.firstTestItemId
    const [board, saved] = await Promise.all([
      studentApi<Leaderboard>(
        `live-tests/leaderboard${qs({ liveTestId: details.id })}`
      ).catch(() => null),
      details.isEnrolled && itemId
        ? studentApi<{ attempt: Saved }>(
            `student/test-item/saved-attempt${qs({ testItemId: itemId })}`
          ).catch(() => ({ attempt: null }))
        : Promise.resolve({ attempt: null }),
    ])
    return { details, board, saved: saved.attempt, loadedAt: Date.now() }
  }, [slug])

  if (loading) return <Loading />
  if (error || !data)
    return <ErrorText>{error ?? "Live test not found"}</ErrorText>

  const { details: d, board, saved, loadedAt } = data
  const itemId = d.mockTestDetails.firstTestItemId
  const start = d.startTime ? Date.parse(d.startTime) : 0
  const end = Date.parse(d.endTime)
  const isLive = loadedAt >= start && loadedAt <= end
  const upcoming = loadedAt < start

  async function begin() {
    const res = await action.run(() =>
      guard(() =>
        studentApi<{ attemptId: number; startedAt: string }>(
          "student/test-item/start-attempt",
          { testItemId: itemId }
        )
      )
    )
    if (res)
      router.push(
        attemptHref(res.attemptId, {
          item: itemId,
          started: res.startedAt,
          live: d.slug || slug,
          duration: d.mockTestDetails.durationMinutes,
        })
      )
  }

  return (
    <div className="flex flex-col gap-4">
      <PageTitle>{d.title}</PageTitle>

      <Section title="Details">
        <div className="flex flex-wrap gap-2">
          {isLive ? (
            <Badge>Live now</Badge>
          ) : upcoming ? (
            <Badge variant="secondary">Upcoming</Badge>
          ) : (
            <Badge variant="outline">Ended</Badge>
          )}
          {d.isEnrolled ? (
            <Badge variant="secondary">Enrolled</Badge>
          ) : (
            <Badge variant="outline">Not enrolled</Badge>
          )}
          {d.hasAttempted && !saved && (
            <Badge variant="secondary">Attempted</Badge>
          )}
        </div>
        <FactGrid
          tone="live"
          rows={[
            {
              label: "Starts",
              value: d.startTime ? date(d.startTime) : "Open now",
            },
            { label: "Ends", value: date(d.endTime) },
            {
              label: "Duration",
              value: `${d.mockTestDetails.durationMinutes} minutes`,
            },
            { label: "Questions", value: d.mockTestDetails.totalQuestions },
            d.hasPrizes && {
              label: "Prize pool",
              value: money(d.totalPrizePool),
            },
          ]}
        />
        {d.description && (
          <p className="text-sm whitespace-pre-line sm:text-base">
            {d.description}
          </p>
        )}

        <ErrorText>{action.error}</ErrorText>

        {!d.isEnrolled ? (
          <Alert>
            <AlertDescription className="flex flex-wrap items-center gap-2">
              You are not enrolled in this live test.
              <LinkButton href={`/live/${encodeURIComponent(d.slug || slug)}`}>
                Enroll
              </LinkButton>
            </AlertDescription>
          </Alert>
        ) : saved ? (
          <div>
            <Button
              size="lg"
              onClick={() =>
                router.push(
                  attemptHref(saved.attemptId, {
                    item: itemId,
                    started: saved.startedAt,
                    live: d.slug || slug,
                    duration: d.mockTestDetails.durationMinutes,
                  })
                )
              }
            >
              Continue my attempt
            </Button>
          </div>
        ) : d.hasAttempted ? (
          <div>
            <LinkButton href={resultsHref(itemId, d.slug || slug)}>
              See my result
            </LinkButton>
          </div>
        ) : isLive ? (
          <div>
            <Button size="lg" disabled={action.busy} onClick={begin}>
              {action.busy ? "Starting..." : "Start test"}
            </Button>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            {upcoming
              ? "The test opens at the start time. Reload this page then."
              : "This live test has ended."}
          </p>
        )}
      </Section>

      <Section title="Leaderboard">
        {board ? (
          <>
            <div className="flex flex-wrap gap-2">
              <Badge variant="outline">{STATUS_LABEL[board.testStatus]}</Badge>
              {board.currentUserRank && (
                <Badge>
                  Your rank #{board.currentUserRank.rank} with{" "}
                  {board.currentUserRank.score} marks
                </Badge>
              )}
            </div>
            <Table
              rows={board.leaderboard}
              rowKey={(r) => `${r.rank}-${r.studentName}`}
              empty="The leaderboard appears once students submit."
              columns={[
                { label: "Rank", render: (r) => `#${r.rank}` },
                { label: "Student", render: (r) => r.studentName },
                { label: "Score", render: (r) => r.score },
                { label: "Time", render: (r) => `${r.timeTaken} min` },
              ]}
            />
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            The leaderboard is not available right now.
          </p>
        )}
      </Section>
    </div>
  )
}
