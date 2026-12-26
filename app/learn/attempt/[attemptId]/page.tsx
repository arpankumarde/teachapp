"use client"

import { useParams, useSearchParams } from "next/navigation"
import { ErrorText, LinkButton, Loading } from "@/components/dash"
import { qs, studentApi } from "@/lib/client"
import { groupQuestions, parseState, type RawQuestion } from "../../_lib/portal"
import { useStudentLoad } from "../../_lib/student"
import { AttemptRunner, type Setup } from "./runner"

type QuestionsRes = {
  calculatorEnabled: boolean
  subjectWiseTiming: boolean
  questionWiseTiming: boolean
  questions: RawQuestion[]
}

type InstructionsRes = {
  testItem: { title: string; durationMinutes: number }
}

type SavedRes = {
  attempt: {
    attemptId: number
    startedAt: string | null
    state: unknown
    liveSecondsLeft: number | null
  } | null
}

export default function AttemptPage() {
  const params = useParams<{ attemptId: string }>()
  const sp = useSearchParams()
  const attemptId = Number(params.attemptId)
  const itemId = Number(sp.get("item"))
  const live = sp.get("live")
  const startedParam = sp.get("started")
  const durationParam = Number(sp.get("duration") ?? 0)

  const { data, error, loading } = useStudentLoad(async (): Promise<Setup> => {
    if (!itemId || !attemptId) throw new Error("This test link is not valid.")
    const testItemId = itemId
    const [questions, info, saved] = await Promise.all([
      studentApi<QuestionsRes>(
        `student/test-item/questions${qs({ testItemId })}`
      ),
      studentApi<InstructionsRes>(
        `student/test-item/instructions${qs({ testItemId })}`
      ).catch(() => null),
      studentApi<SavedRes>(
        `student/test-item/saved-attempt${qs({ testItemId })}`
      ).catch(() => ({ attempt: null })),
    ])

    const subjects = groupQuestions(questions.questions ?? [])
    if (subjects.length === 0) throw new Error("This test has no questions.")

    const mine =
      saved.attempt && saved.attempt.attemptId === attemptId
        ? saved.attempt
        : null
    const startedRaw = startedParam ?? mine?.startedAt ?? null
    const startedParsed = startedRaw ? Date.parse(startedRaw) : NaN
    const startedAt = Number.isNaN(startedParsed) ? Date.now() : startedParsed

    const subjectWise = Boolean(questions.subjectWiseTiming)
    const questionWise = Boolean(questions.questionWiseTiming)
    const subjectSum = subjects.reduce((n, s) => n + s.durationMinutes, 0)
    const durationMinutes =
      info?.testItem.durationMinutes || durationParam || subjectSum

    return {
      attemptId,
      itemId,
      live,
      title: info?.testItem.title ?? "Test",
      subjects,
      subjectWise,
      questionWise,
      noLimit: !subjectWise && !questionWise && !(durationMinutes > 0),
      durationSeconds: durationMinutes * 60,
      startedAt,
      // Live tests run without it, as on Testkart.
      calculator: !live && questions.calculatorEnabled,
      restored: mine ? parseState(mine.state) : null,
      liveSecondsLeft: mine?.liveSecondsLeft ?? null,
    }
  }, [attemptId, itemId])

  if (loading) return <Loading />
  if (error || !data)
    return (
      <div className="flex flex-col items-start gap-4">
        <ErrorText>{error ?? "Could not load the test"}</ErrorText>
        <LinkButton href="/learn/tests">Back to my tests</LinkButton>
      </div>
    )
  return <AttemptRunner setup={data} />
}
