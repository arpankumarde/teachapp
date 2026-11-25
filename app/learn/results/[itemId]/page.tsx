"use client"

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
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { qs, studentApi } from "@/lib/client"
import { cn } from "@/lib/utils"
import { Html } from "../../_components/html"
import { clock, kindOf, LETTERS } from "../../_lib/portal"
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
  if (r.isCorrect) return <Badge>Correct</Badge>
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
            "flex flex-wrap items-start gap-2 rounded-xl border p-3",
            correct.has(l) && "border-primary bg-muted"
          )}
        >
          <span className="font-medium">{l}.</span>
          <Html html={r[`option${l}`]} className="flex-1" />
          {correct.has(l) && <Badge>Correct answer</Badge>}
          {chosen.has(l) && <Badge variant="secondary">Your answer</Badge>}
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
          <div key={left} className="grid gap-1 rounded-xl border p-3">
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

  const { data, error, loading } = useStudentLoad(
    () =>
      studentApi<Results>(
        `student/test-attempts/latest-results${qs({ testItemId })}`
      ),
    [testItemId]
  )

  if (loading) return <Loading />
  if (error || !data)
    return <ErrorText>{error ?? "No result for this test yet"}</ErrorText>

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
              <LinkButton href={`/learn/test/${data.mockTestId}`}>
                Back to series
              </LinkButton>
            </>
          )
        }
      >
        Result: {data.testPackageTitle}
      </PageTitle>

      <Section title="Summary">
        <div className="grid gap-2 text-sm sm:grid-cols-3">
          <span className="text-lg font-semibold">
            Score {data.score} / {data.maxPossibleMarks}
          </span>
          <span>
            Correct {data.correctAnswers} of {data.totalQuestions}
          </span>
          <span>Attempted {attempted}</span>
          <span>Time taken {clock(data.timeTaken)}</span>
          <span>Submitted {date(data.completedAt)}</span>
        </div>
      </Section>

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
              <div className="rounded-xl bg-muted p-3">
                <Html html={r.paragraphText} />
              </div>
            )}
            <Html html={r.questionText} />
            <Answer r={r} />
            {r.explanation && (
              <div className="flex flex-col gap-1 rounded-xl border p-3">
                <span className="text-sm font-medium">Explanation</span>
                <Html html={r.explanation} />
              </div>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
