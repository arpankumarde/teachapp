"use client"

import { useRef, useState } from "react"
import {
  Button,
  Checkbox,
  ErrorText,
  Field,
  Input,
  Select,
  Textarea,
  useAction,
} from "@/components/dash"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"
import {
  QUESTION_TYPES,
  uploadEditorImage,
  type MatchData,
  type QuestionFields,
  type QuestionType,
  type SubjectSection,
} from "../_lib/api"

const LETTERS = ["A", "B", "C", "D", "E"] as const
type Letter = (typeof LETTERS)[number]
const OPTION_KEYS = {
  A: "optionA",
  B: "optionB",
  C: "optionC",
  D: "optionD",
  E: "optionE",
} as const

export type QuestionInitial = Partial<QuestionFields> & {
  sectionId?: number | null
  subjectName?: string | null
  tags?: string[] | null
  examId?: number | null
}

type Form = {
  questionType: QuestionType
  questionText: string
  paragraphText: string
  optionA: string
  optionB: string
  optionC: string
  optionD: string
  optionE: string
  correctOption: string
  correctOptions: string[]
  partialMarking: boolean
  numericalAnswer: string
  numericalTolerance: string
  leftItems: string
  rightItems: string
  matches: string
  positiveMarks: string
  negativeMarks: string
  durationSeconds: string
  explanation: string
  sectionId: string
  subjectName: string
  tags: string
  examId: string
}

const str = (v: unknown) => (v == null ? "" : String(v))

function toForm(q: QuestionInitial = {}): Form {
  const m: MatchData | null = q.matchData ?? null
  return {
    questionType: (q.questionType as QuestionType) ?? "single_correct_mcq",
    questionText: q.questionText ?? "",
    paragraphText: q.paragraphText ?? "",
    optionA: q.optionA ?? "",
    optionB: q.optionB ?? "",
    optionC: q.optionC ?? "",
    optionD: q.optionD ?? "",
    optionE: q.optionE ?? "",
    correctOption: q.correctOption ?? "",
    correctOptions: q.correctOptions ?? [],
    partialMarking: !!q.partialMarking,
    numericalAnswer: str(q.numericalAnswer),
    numericalTolerance: str(q.numericalTolerance ?? 0),
    leftItems: (m?.leftItems ?? []).join("\n"),
    rightItems: (m?.rightItems ?? []).join("\n"),
    matches: m
      ? m.leftItems
          .map((_, i) => {
            const r = m.correctMatches[String(i)]
            return r == null ? "" : String.fromCharCode(65 + Number(r))
          })
          .join(",")
      : "",
    positiveMarks: str(q.positiveMarks ?? 4),
    negativeMarks: str(q.negativeMarks ?? 0),
    durationSeconds: str(q.durationSeconds),
    explanation: q.explanation ?? "",
    sectionId: str(q.sectionId),
    subjectName: q.subjectName ?? "",
    tags: (q.tags ?? []).join(", "),
    examId: str(q.examId),
  }
}

const hasOptions = (t: QuestionType) =>
  t !== "numerical" && t !== "match_the_following"

// The body Testkart's question create and update endpoints expect for this type.
function toPayload(f: Form, mode: "test" | "bank") {
  const lines = (s: string) =>
    s
      .split("\n")
      .map((x) => x.trim())
      .filter(Boolean)
  const p: Record<string, unknown> = {
    questionType: f.questionType,
    questionText: f.questionText,
    positiveMarks: Number(f.positiveMarks || 0),
    negativeMarks: Math.abs(Number(f.negativeMarks || 0)),
    explanation: f.explanation.trim() ? f.explanation : null,
    durationSeconds: f.durationSeconds ? Number(f.durationSeconds) : null,
  }
  if (hasOptions(f.questionType)) {
    for (const l of LETTERS) p[OPTION_KEYS[l]] = f[OPTION_KEYS[l]]
    if (!f.optionE.trim()) p.optionE = null
    if (f.questionType === "multiple_correct_mcq") {
      p.correctOptions = f.correctOptions
      p.partialMarking = f.partialMarking
    } else {
      p.correctOption = f.correctOption
    }
    if (f.questionType === "comprehension") p.paragraphText = f.paragraphText
  } else if (f.questionType === "numerical") {
    p.numericalAnswer = Number(f.numericalAnswer)
    p.numericalTolerance = Number(f.numericalTolerance || 0)
  } else {
    const leftItems = lines(f.leftItems)
    const rightItems = lines(f.rightItems)
    const picks = f.matches.split(",").map((x) => x.trim().toUpperCase())
    const correctMatches: Record<string, string> = {}
    leftItems.forEach((_, i) => {
      const letter = picks[i]
      if (letter) correctMatches[String(i)] = String(letter.charCodeAt(0) - 65)
    })
    p.matchData = { leftItems, rightItems, correctMatches }
  }
  if (mode === "test") {
    p.sectionId = f.sectionId ? Number(f.sectionId) : null
  } else {
    p.subjectName = f.subjectName.trim() || null
    p.tags = f.tags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean)
    p.examId = f.examId ? Number(f.examId) : null
  }
  return p
}

function ImageButton({ onInsert }: { onInsert: (html: string) => void }) {
  const ref = useRef<HTMLInputElement>(null)
  const { busy, error, run } = useAction()
  return (
    <span className="flex flex-col gap-1">
      <input
        ref={ref}
        type="file"
        accept="image/jpeg,image/png,image/gif,image/webp"
        className="hidden"
        onChange={async (e) => {
          const file = e.target.files?.[0]
          e.target.value = ""
          if (!file) return
          const url = await run(() => uploadEditorImage(file))
          if (url) onInsert(`<img src="${url}" alt="" />`)
        }}
      />
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={busy}
        onClick={() => ref.current?.click()}
      >
        {busy ? "Uploading..." : "Add image"}
      </Button>
      <ErrorText>{error}</ErrorText>
    </span>
  )
}

export function QuestionForm({
  initial,
  mode,
  sections = [],
  exams = [],
  onSubmit,
  submitLabel = "Save question",
}: {
  initial?: QuestionInitial
  mode: "test" | "bank"
  sections?: SubjectSection[]
  exams?: { id: number; examName: string }[]
  onSubmit: (payload: Record<string, unknown>) => Promise<unknown>
  submitLabel?: string
}) {
  const [f, setF] = useState<Form>(() => toForm(initial))
  const { busy, error, run } = useAction()
  const set = <K extends keyof Form>(k: K, v: Form[K]) =>
    setF((p) => ({ ...p, [k]: v }))
  const append = (k: keyof Form) => (html: string) =>
    setF((p) => ({ ...p, [k]: `${p[k]}${html}` }))

  const richField = (k: keyof Form, label: string, rows = 4) => (
    <div className="flex flex-col gap-2">
      <div className="flex items-end justify-between gap-2">
        <Label htmlFor={`qf-${k}`}>{label}</Label>
        <ImageButton onInsert={append(k)} />
      </div>
      <Textarea
        id={`qf-${k}`}
        rows={rows}
        value={f[k] as string}
        onChange={(e) => set(k, e.target.value as never)}
      />
    </div>
  )

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={async (e) => {
        e.preventDefault()
        await run(() => onSubmit(toPayload(f, mode)))
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Question type">
          <Select
            value={f.questionType}
            onChange={(e) =>
              set("questionType", e.target.value as QuestionType)
            }
            options={QUESTION_TYPES}
          />
        </Field>
        {mode === "test" && sections.length > 0 && (
          <Field label="Section">
            <Select
              value={f.sectionId}
              onChange={(e) => set("sectionId", e.target.value)}
              options={[
                { value: "", label: "No section" },
                ...sections.map((s) => ({
                  value: s.id,
                  label: s.sectionName,
                })),
              ]}
            />
          </Field>
        )}
      </div>

      {f.questionType === "comprehension" &&
        richField("paragraphText", "Passage (HTML allowed)", 5)}
      {richField("questionText", "Question text (HTML allowed)")}

      {hasOptions(f.questionType) && (
        <div className="grid gap-3 sm:grid-cols-2">
          {LETTERS.map((l) => (
            <Field
              key={l}
              label={`Option ${l}${l === "E" ? " (optional)" : ""}`}
            >
              <Textarea
                rows={2}
                value={f[OPTION_KEYS[l]]}
                onChange={(e) => set(OPTION_KEYS[l], e.target.value)}
              />
            </Field>
          ))}
        </div>
      )}

      {f.questionType === "multiple_correct_mcq" ? (
        <div className="flex flex-col gap-2">
          <Label>Correct options</Label>
          <div className="flex flex-wrap gap-4">
            {LETTERS.map((l) => (
              <Checkbox
                key={l}
                label={l}
                checked={f.correctOptions.includes(l)}
                onCheckedChange={(on) =>
                  set(
                    "correctOptions",
                    on
                      ? [...f.correctOptions, l].sort()
                      : f.correctOptions.filter((x) => x !== l)
                  )
                }
              />
            ))}
          </div>
          <div className="flex items-center gap-2">
            <Switch
              id="qf-partial"
              checked={f.partialMarking}
              onCheckedChange={(v) => set("partialMarking", v)}
            />
            <Label htmlFor="qf-partial">Partial marking</Label>
          </div>
        </div>
      ) : hasOptions(f.questionType) ? (
        <Field label="Correct option">
          <Select
            value={f.correctOption}
            onChange={(e) => set("correctOption", e.target.value as Letter)}
            options={[
              { value: "", label: "Pick the answer" },
              ...LETTERS.map((l) => ({ value: l, label: `Option ${l}` })),
            ]}
          />
        </Field>
      ) : null}

      {f.questionType === "numerical" && (
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Numerical answer">
            <Input
              type="number"
              step="any"
              value={f.numericalAnswer}
              onChange={(e) => set("numericalAnswer", e.target.value)}
            />
          </Field>
          <Field label="Tolerance (+/-)">
            <Input
              type="number"
              step="any"
              min={0}
              value={f.numericalTolerance}
              onChange={(e) => set("numericalTolerance", e.target.value)}
            />
          </Field>
        </div>
      )}

      {f.questionType === "match_the_following" && (
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Column A items" hint="One item per line">
            <Textarea
              value={f.leftItems}
              onChange={(e) => set("leftItems", e.target.value)}
            />
          </Field>
          <Field
            label="Column B items"
            hint="One per line, lettered A, B, C..."
          >
            <Textarea
              value={f.rightItems}
              onChange={(e) => set("rightItems", e.target.value)}
            />
          </Field>
          <Field
            label="Correct matches"
            hint="Column B letter for each column A item in order, e.g. B,A,C"
          >
            <Input
              value={f.matches}
              onChange={(e) => set("matches", e.target.value)}
            />
          </Field>
        </div>
      )}

      <Separator />
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Marks for correct answer">
          <Input
            type="number"
            step="any"
            min={0}
            value={f.positiveMarks}
            onChange={(e) => set("positiveMarks", e.target.value)}
          />
        </Field>
        <Field label="Negative marks" hint="Deducted for a wrong answer">
          <Input
            type="number"
            step="any"
            min={0}
            value={f.negativeMarks}
            onChange={(e) => set("negativeMarks", e.target.value)}
          />
        </Field>
        <Field label="Time (seconds)" hint="For question-wise timing">
          <Input
            type="number"
            min={1}
            value={f.durationSeconds}
            onChange={(e) => set("durationSeconds", e.target.value)}
          />
        </Field>
      </div>

      {mode === "bank" && (
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Subject">
            <Input
              value={f.subjectName}
              onChange={(e) => set("subjectName", e.target.value)}
            />
          </Field>
          <Field label="Tags" hint="Comma separated">
            <Input
              value={f.tags}
              onChange={(e) => set("tags", e.target.value)}
            />
          </Field>
          <Field label="Exam">
            <Select
              value={f.examId}
              onChange={(e) => set("examId", e.target.value)}
              options={[
                { value: "", label: "None" },
                ...exams.map((x) => ({ value: x.id, label: x.examName })),
              ]}
            />
          </Field>
        </div>
      )}

      {richField("explanation", "Explanation (optional)", 3)}

      <ErrorText>{error}</ErrorText>
      <div>
        <Button type="submit" disabled={busy}>
          {busy ? "Saving..." : submitLabel}
        </Button>
      </div>
    </form>
  )
}
