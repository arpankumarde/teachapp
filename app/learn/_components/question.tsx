import { LetterBubble } from "@/components/site/letter-bubble"
import { cn } from "@/lib/utils"
import { kindOf, LETTERS } from "../_lib/portal"
import { Html } from "./html"

export type AnsweredQuestion = {
  questionType: string
  optionA: string | null
  optionB: string | null
  optionC: string | null
  optionD: string | null
  optionE: string | null
  correctOption: string | null
  correctOptions: string[] | null
  correctNumericalAnswer: number | string | null
  numericalTolerance?: number | null
  matchData: { correctMatches?: Record<string, string> } | null
}

// What the student answered. Left out where only the question is shown.
export type Given = {
  selectedOption: string | null
  selectedOptions: string[] | null
  studentNumericalAnswer: number | null
  matchAnswers: Record<string, string> | null
}

function lettersOf(
  many: string[] | null | undefined,
  one: string | null | undefined
) {
  return new Set(many?.length ? many : one ? [one] : [])
}

function Options({ q, given }: { q: AnsweredQuestion; given?: Given }) {
  const correct = lettersOf(q.correctOptions, q.correctOption)
  const chosen = lettersOf(given?.selectedOptions, given?.selectedOption)
  return (
    <div className="flex flex-col gap-2">
      {LETTERS.filter((l) => q[`option${l}`]).map((l) => (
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
          <Html html={q[`option${l}`]} className="flex-1" />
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

export function QuestionAnswer({
  q,
  given,
}: {
  q: AnsweredQuestion
  given?: Given
}) {
  const kind = kindOf(q.questionType)
  if (kind === "numerical") {
    return (
      <div className="grid gap-1 text-sm">
        {given && (
          <span>Your answer: {given.studentNumericalAnswer ?? "-"}</span>
        )}
        <span>
          Correct answer: {q.correctNumericalAnswer ?? "-"}
          {q.numericalTolerance
            ? ` (plus or minus ${q.numericalTolerance})`
            : ""}
        </span>
      </div>
    )
  }
  if (kind === "match") {
    const correct = q.matchData?.correctMatches ?? {}
    return (
      <div className="flex flex-col gap-2 text-sm">
        {Object.keys(correct).map((left) => (
          <div key={left} className="grid gap-1 rounded-lg border p-3">
            <Html html={left} />
            {given && (
              <span>
                Your match:{" "}
                <Html
                  html={given.matchAnswers?.[left] ?? "-"}
                  className="inline"
                />
              </span>
            )}
            <span>
              Correct match: <Html html={correct[left]} className="inline" />
            </span>
          </div>
        ))}
      </div>
    )
  }
  return <Options q={q} given={given} />
}

export function Explanation({ html }: { html: string | null }) {
  if (!html) return null
  return (
    <div className="flex flex-col gap-1 rounded-lg border p-3">
      <span className="text-base font-semibold">Explanation</span>
      <Html html={html} />
    </div>
  )
}
