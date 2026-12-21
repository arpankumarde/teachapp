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
import { LetterBubble } from "@/components/site/letter-bubble"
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
import { cn } from "@/lib/utils"
import { FactGrid } from "../../_components/facts"
import { Html } from "../../_components/html"
import { clock, kindOf, LETTERS } from "../../_lib/portal"
import { useScope } from "../../_lib/scope"
import { hasSeries, seriesBackHref } from "../../_lib/series"
import { useStudentLoad } from "../../_lib/student"

type ResultItem = {
  questionId: number
  questionText: string
  questionType: string
  optionA: string | null
  optionB: string | null
  optionC: string | null
  optionD: string | null
  optionE: string | null
  correctOption: string | null
  correctOptions: string[] | null
  correctNumericalAnswer: number | null
  numericalTolerance: number | null
  matchData: { correctMatches: Record<string, string> } | null
  paragraphText: string | null
  explanation: string | null
  selectedOption: string | null
  selectedOptions: string[] | null
  studentNumericalAnswer: number | null
  matchAnswers: Record<string, string> | null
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

function Options({ r }: { r: ResultItem }) {
  const correct = new Set(
    r.correctOptions?.length
      ? r.correctOptions
      : r.correctOption
        ? [r.correctOption]
        : []
  )
  const chosen = new Set(
    r.selectedOptions?.length
      ? r.selectedOptions
      : r.selectedOption
        ? [r.selectedOption]
        : []
  )
  return (
    <div className="flex flex-col gap-2">
      {LETTERS.filter((l) => r[`option${l}`]).map((l) => (
        <div
          key={l}
          className={cn(
            "flex flex-wrap items-center gap-3 rounded-lg border p-2.5",
            correct.has(l)
              ? "border-paper-notes-ink bg-paper-notes"
              : chosen.has(l) && "border-destructive"
          )}
        >
          <LetterBubble letter={l} filled={chosen.has(l)} />
          <span className="sr-only">{l}.</span>
          <Html html={r[`option${l}`]} className="flex-1" />
          {(correct.has(l) || chosen.has(l)) && (
            <span
              className={cn(
                "text-sm font-semibold",
                correct.has(l) ? "text-paper-notes-ink" : "text-destructive"
              )}
            >
              {correct.has(l)
                ? chosen.has(l)
                  ? "Your answer, correct"
                  : "Correct answer"
                : "Your answer"}
            </span>
          )}
        </div>
      ))}
    </div>
  )
}

function Answer({ r }: { r: ResultItem }) {
  const kind = kindOf(r.questionType)
  if (kind === "numerical") {
    return (
      <div className="grid gap-1 text-sm">
        <span>Your answer: {r.studentNumericalAnswer ?? "-"}</span>
        <span>
          Correct answer: {r.correctNumericalAnswer ?? "-"}
          {r.numericalTolerance
            ? ` (plus or minus ${r.numericalTolerance})`
            : ""}
        </span>
      </div>
    )
  }
  if (kind === "match") {
    const correct = r.matchData?.correctMatches ?? {}
    return (
      <div className="flex flex-col gap-2 text-sm">
        {Object.keys(correct).map((left) => (
          <div key={left} className="grid gap-1 rounded-lg border p-3">
            <Html html={left} />
            <span>
              Your match:{" "}
              <Html html={r.matchAnswers?.[left] ?? "-"} className="inline" />
            </span>
            <span>
              Correct match: <Html html={correct[left]} className="inline" />
            </span>
          </div>
        ))}
      </div>
    )
  }
  return <Options r={r} />
}

export default function ResultsPage() {
  const { itemId } = useParams<{ itemId: string }>()
  const live = useSearchParams().get("live")
  const testItemId = Number(itemId)
  const scope = useScope()

  const { data, error, loading } = useStudentLoad(async () => {
    const results = await studentApi<Results>(
      `student/test-attempts/latest-results${qs({ testItemId })}`
    )
    const owned = live ? true : await hasSeries(results.mockTestId)
    return { ...results, owned }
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

      {offer && (
        <section
          aria-labelledby="full-series"
          className="mb-2 flex flex-wrap items-center justify-between gap-4 rounded-lg bg-paper-test p-4 sm:p-5"
        >
          <div className="min-w-0 flex-1 basis-64">
            <h2 id="full-series" className="text-xl font-bold">
              Keep practising
            </h2>
            <p className="mt-1 text-base">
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
            <Answer r={r} />
            {r.explanation && (
              <div className="flex flex-col gap-1 rounded-lg border p-3">
                <span className="text-base font-semibold">Explanation</span>
                <Html html={r.explanation} />
              </div>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
