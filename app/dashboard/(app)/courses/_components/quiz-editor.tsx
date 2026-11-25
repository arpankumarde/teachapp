"use client"

import { Button, Field, Input, Select, Textarea } from "@/components/dash"
import { Card, CardContent } from "@/components/ui/card"

type Answer = "A" | "B" | "C" | "D"
type OptionKey = "optionA" | "optionB" | "optionC" | "optionD"

export type QuizQuestion = {
  id: string
  questionText: string
  optionA: string
  optionB: string
  optionC: string
  optionD: string
  correctAnswer: Answer
  explanation?: string
}

const OPTIONS: { key: OptionKey; letter: Answer }[] = [
  { key: "optionA", letter: "A" },
  { key: "optionB", letter: "B" },
  { key: "optionC", letter: "C" },
  { key: "optionD", letter: "D" },
]

// Same JSON shape as Testkart's quiz lesson: { questions: [...] } in textContent.
export function parseQuiz(text: string | null): QuizQuestion[] {
  if (!text) return []
  try {
    const data = JSON.parse(text) as { questions?: QuizQuestion[] }
    return Array.isArray(data.questions) ? data.questions : []
  } catch {
    return []
  }
}

export function QuizEditor({
  questions,
  onChange,
}: {
  questions: QuizQuestion[]
  onChange: (questions: QuizQuestion[]) => void
}) {
  const patch = (i: number, p: Partial<QuizQuestion>) =>
    onChange(questions.map((q, j) => (j === i ? { ...q, ...p } : q)))

  return (
    <div className="flex flex-col gap-3">
      {questions.map((q, i) => (
        <Card key={q.id} size="sm">
          <CardContent className="flex flex-col gap-3">
            <Field label={`Question ${i + 1}`}>
              <Textarea
                rows={2}
                value={q.questionText}
                onChange={(e) => patch(i, { questionText: e.target.value })}
              />
            </Field>
            <div className="grid gap-2 sm:grid-cols-2">
              {OPTIONS.map((o) => (
                <Field key={o.key} label={`Option ${o.letter}`}>
                  <Input
                    value={q[o.key]}
                    onChange={(e) => patch(i, { [o.key]: e.target.value })}
                  />
                </Field>
              ))}
            </div>
            <Field label="Correct answer">
              <Select
                value={q.correctAnswer}
                onChange={(e) =>
                  patch(i, { correctAnswer: e.target.value as Answer })
                }
                options={OPTIONS.map((o) => ({
                  value: o.letter,
                  label: o.letter,
                }))}
              />
            </Field>
            <Field label="Explanation (optional)">
              <Textarea
                rows={2}
                value={q.explanation ?? ""}
                onChange={(e) => patch(i, { explanation: e.target.value })}
              />
            </Field>
            <div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => onChange(questions.filter((_, j) => j !== i))}
              >
                Remove question
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
      <div>
        <Button
          type="button"
          variant="outline"
          onClick={() =>
            onChange([
              ...questions,
              {
                id: `q-${Date.now()}`,
                questionText: "",
                optionA: "",
                optionB: "",
                optionC: "",
                optionD: "",
                correctAnswer: "A",
                explanation: "",
              },
            ])
          }
        >
          Add question
        </Button>
      </div>
    </div>
  )
}
