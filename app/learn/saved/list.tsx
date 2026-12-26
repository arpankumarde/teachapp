"use client"

import { Button, Empty, ErrorText, Loading, useAction } from "@/components/dash"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { studentApi } from "@/lib/client"
import { Html } from "../_components/html"
import { Explanation, QuestionAnswer } from "../_components/question"
import { readSaved, savedQuestions, type SavedQuestion } from "../_lib/saved"
import { useScope } from "../_lib/scope"
import { useGuard, useStudentLoad } from "../_lib/student"
import { kindOf, LETTERS } from "../_lib/portal"

type Enrolled = { enrolledTests: { title: string; teacherId: number }[] }

export function SavedList() {
  const scope = useScope()
  const guard = useGuard()
  const action = useAction()
  const { data, error, loading, setData } = useStudentLoad(async () => {
    // Series no longer on sale still count when the student has them.
    const mine = await studentApi<Enrolled>("student/enrolled-tests").catch(
      () => ({ enrolledTests: [] }) as Enrolled
    )
    const titles = new Set([
      ...scope.series.map((s) => s.title),
      ...mine.enrolledTests
        .filter((t) => t.teacherId === scope.teacherId)
        .map((t) => t.title),
      ...scope.liveTitles,
    ])
    return { titles, ...(await readSaved(titles, 0)) }
  }, [])

  if (loading) return <Loading />
  if (error || !data)
    return <ErrorText>{error ?? "Could not load your questions"}</ErrorText>

  const { titles, rows, next } = data

  async function more() {
    if (next === null) return
    const res = await action.run(() => guard(() => readSaved(titles, next)))
    if (!res) return
    setData((d) => {
      if (!d) return d
      const have = new Set(d.rows.map((r) => r.id))
      return {
        ...d,
        rows: [...d.rows, ...res.rows.filter((r) => !have.has(r.id))],
        next: res.next,
      }
    })
  }

  async function remove(id: number) {
    const ok = await action.run(() =>
      guard(() => savedQuestions({ action: "set", id, saved: false }))
    )
    if (ok !== null)
      setData((d) => d && { ...d, rows: d.rows.filter((r) => r.id !== id) })
  }

  return (
    <div className="flex flex-col gap-4">
      {rows.length === 0 && next === null && (
        <Empty>
          Nothing saved yet. Use Save question while you take a test or read a
          result, and it shows up here.
        </Empty>
      )}
      {rows.map((q) => (
        <SavedCard
          key={q.id}
          q={q}
          busy={action.busy}
          onRemove={() => void remove(q.id)}
        />
      ))}
      <ErrorText>{action.error}</ErrorText>
      {next !== null && (
        <div>
          <Button
            variant="outline"
            disabled={action.busy}
            onClick={() => void more()}
          >
            {action.busy ? "Loading..." : "Show more"}
          </Button>
        </div>
      )}
    </div>
  )
}

function SavedCard({
  q,
  busy,
  onRemove,
}: {
  q: SavedQuestion
  busy: boolean
  onRemove: () => void
}) {
  const kind = kindOf(q.questionType)
  const hasOptions = kind === "single" || kind === "multiple"
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle>{q.paper}</CardTitle>
        <CardDescription>{q.series}</CardDescription>
        <CardAction>
          <Button
            variant="outline"
            size="sm"
            disabled={busy}
            onClick={onRemove}
          >
            Remove
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {q.paragraphText && (
          <div className="rounded-lg bg-muted p-3">
            <Html html={q.paragraphText} />
          </div>
        )}
        <Html html={q.questionText} />
        <details className="group flex flex-col">
          {hasOptions && (
            <summary className="list-none [&::-webkit-details-marker]:hidden">
              <ul className="mb-3 flex flex-col gap-2 group-open:hidden">
                {LETTERS.filter((l) => q[`option${l}`]).map((l) => (
                  <li key={l} className="flex gap-2 rounded-lg border p-2.5">
                    <span className="font-semibold">{l}.</span>
                    <Html html={q[`option${l}`]} className="min-w-0 flex-1" />
                  </li>
                ))}
              </ul>
              <ShowAnswer />
            </summary>
          )}
          {!hasOptions && (
            <summary className="list-none [&::-webkit-details-marker]:hidden">
              <ShowAnswer />
            </summary>
          )}
          <div className="mt-3 flex flex-col gap-3">
            <QuestionAnswer
              q={{ ...q, correctNumericalAnswer: q.numericalAnswer }}
            />
            <Explanation html={q.explanation} />
          </div>
        </details>
      </CardContent>
    </Card>
  )
}

function ShowAnswer() {
  return (
    <span className="cursor-pointer text-base font-semibold text-primary hover:underline">
      <span className="group-open:hidden">Show answer</span>
      <span className="hidden group-open:inline">Hide answer</span>
    </span>
  )
}
