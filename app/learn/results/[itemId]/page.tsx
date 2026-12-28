"use client"

import Link from "next/link"
import { useParams, useSearchParams } from "next/navigation"
import {
  ErrorText,
  LinkButton,
  Loading,
  PageTitle,
  Section,
  date,
} from "@/components/dash"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { qs, studentApi } from "@/lib/client"
import { FactGrid } from "../../_components/facts"
import { Html } from "../../_components/html"
import { TestLeaderboard } from "../../_components/leaderboard"
import {
  Explanation,
  QuestionAnswer,
  type AnsweredQuestion,
  type Given,
} from "../../_components/question"
import { ReviewButton } from "../../_components/review"
import { SaveButton, useSaved } from "../../_components/save-question"
import { clock } from "../../_lib/portal"
import { useScope } from "../../_lib/scope"
import { readSeries, seriesBackHref } from "../../_lib/series"
import { useStudentLoad } from "../../_lib/student"

type ResultItem = AnsweredQuestion &
  Given & {
    questionId: number
    questionText: string
    paragraphText: string | null
    explanation: string | null
    isCorrect: boolean | null
    marksObtained: number
  }

type Results = {
  attemptId: number
  score: number
  maxPossibleMarks: number
  correctAnswers: number
  totalQuestions: number
  timeTaken: number
  completedAt: string | null
  mockTestId: number
  testPackageTitle: string
  results: ResultItem[]
}

function Status({ r }: { r: ResultItem }) {
  if (r.isCorrect === null)
    return <Badge variant="outline">Not attempted</Badge>
  if (r.isCorrect)
    return (
      <Badge className="bg-paper-notes text-paper-notes-ink">Correct</Badge>
    )
  return <Badge variant="destructive">Wrong</Badge>
}

export default function ResultsPage() {
  const { itemId } = useParams<{ itemId: string }>()
  const live = useSearchParams().get("live")
  const testItemId = Number(itemId)
  const scope = useScope()
  const saved = useSaved()

  const { data, error, loading } = useStudentLoad(async () => {
    const results = await studentApi<Results>(
      `student/test-attempts/latest-results${qs({ testItemId })}`
    )
    const series = live
      ? { owned: true, hasReviewed: false }
      : await readSeries(results.mockTestId)
    return { ...results, ...series }
  }, [testItemId])

  if (loading) return <Loading />
  if (error || !data)
    return <ErrorText>{error ?? "No result for this test yet"}</ErrorText>

  const offer =
    data.owned === false
      ? scope.series.find((s) => s.id === data.mockTestId)
      : undefined
  const attempted = data.results.filter((r) => r.isCorrect !== null).length

  return (
    <div className="flex flex-col gap-4">
      <PageTitle
        actions={
          live ? (
            <LinkButton href={`/learn/live/${encodeURIComponent(live)}`}>
              Back to live test
            </LinkButton>
          ) : (
            <>
              <LinkButton href={`/learn/item/${testItemId}`}>
                Take it again
              </LinkButton>
              <LinkButton
                href={seriesBackHref(scope, data.mockTestId, data.owned)}
              >
                Back to series
              </LinkButton>
            </>
          )
        }
      >
        Result: {data.testPackageTitle}
      </PageTitle>

      <Section title="Summary">
        <FactGrid
          tone="test"
          rows={[
            {
              label: "Score",
              value: `${data.score} of ${data.maxPossibleMarks}`,
            },
            {
              label: "Correct",
              value: `${data.correctAnswers} of ${data.totalQuestions}`,
            },
            { label: "Attempted", value: attempted },
            { label: "Time taken", value: clock(data.timeTaken) },
            { label: "Submitted", value: date(data.completedAt) },
          ]}
        />
      </Section>

      {!live && (
        <section
          aria-labelledby="rate-series"
          className="flex flex-wrap items-center gap-x-4 gap-y-3"
        >
          <h2 id="rate-series" className="text-base font-semibold">
            How is this test series so far?
          </h2>
          <ReviewButton
            kind="test"
            id={data.mockTestId}
            title={data.testPackageTitle}
            given={data.hasReviewed ? { rating: null, text: null } : null}
          />
        </section>
      )}

      {!live && <TestLeaderboard testItemId={testItemId} />}

      {offer && (
        <section
          aria-labelledby="full-series"
          className="mb-2 flex flex-wrap items-center justify-between gap-4 rounded-lg bg-paper-test p-4 sm:p-5"
        >
          <div className="min-w-0 flex-1 basis-64">
            <h2 id="full-series" className="text-lg font-bold">
              Keep practising
            </h2>
            <p className="mt-1 text-sm sm:text-base">
              This free test is part of {offer.title}
              {offer.totalTests && offer.totalTests > 1
                ? `, a series of ${offer.totalTests} tests.`
                : "."}
            </p>
          </div>
          <Link
            href={`/test/${encodeURIComponent(offer.slug)}`}
            className={buttonVariants({ size: "lg" })}
          >
            See the full series
          </Link>
        </section>
      )}

      {data.results.map((r, i) => (
        <Card key={r.questionId} size="sm">
          <CardHeader>
            <CardTitle>Question {i + 1}</CardTitle>
            <CardAction className="flex gap-1">
              <Status r={r} />
              <Badge variant="outline">Marks {r.marksObtained}</Badge>
            </CardAction>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {r.paragraphText && (
              <div className="rounded-lg bg-muted p-3">
                <Html html={r.paragraphText} />
              </div>
            )}
            <Html html={r.questionText} />
            <QuestionAnswer q={r} given={r} />
            <Explanation html={r.explanation} />
            {!live && (
              <div className="flex gap-2">
                <SaveButton id={r.questionId} saved={saved} />
              </div>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
