"use client"

import { ClientApiError, teacherApi } from "@/lib/client"

export type Num = number | string | null

export type TeacherTest = {
  id: number
  title: string
  slug: string
  description: string | null
  longDescription: string | null
  price: number
  discountPrice: Num
  isFree: boolean
  isPublished: boolean
  thumbnailUrl: string | null
  thumbnailFileId: string | null
  introVideoUrl: string | null
  language: string | null
  languages: string[] | null
  examName: string | null
  exams?: { examName?: string; name?: string }[]
  whatYouLearn: unknown
  requirements: unknown
  visibility: "public" | "unlisted"
  testItemsCount: number
  totalQuestions: number
  studentsEnrolled: number
  inReview: boolean
  rejection: { reason: string | null; rejectedAt: string | null } | null
  expiresAt: string | null
  createdAt: string | null
}

export type TestItem = {
  id: number
  packageId: number
  title: string
  description: string | null
  durationMinutes: number
  isFree: boolean
  calculatorEnabled: boolean
  subjectWiseTiming: boolean
  questionWiseTiming: boolean
  subject: string
  scheduledDate: string | null
  orderIndex: number
  questionsCount: number
  subjectsCount: number
  totalSubjectDurationMinutes: number | null
  totalQuestionDurationMinutes: number | null
  missingAnswerCount: number
}

export type Subject = {
  id: number
  testItemId: number
  subjectName: string
  orderIndex: number
  maxAttemptsAllowed: number | null
  durationMinutes: number | null
  description: string | null
  actualQuestionCount: number
}

export type SubjectSection = {
  id: number
  subjectId: number
  sectionName: string
  maxAttemptsAllowed: number | null
  orderIndex: number
}

export type QuestionType =
  | "single_correct_mcq"
  | "multiple_correct_mcq"
  | "numerical"
  | "match_the_following"
  | "comprehension"
  | "assertion_reason"

export type MatchData = {
  leftItems: string[]
  rightItems: string[]
  correctMatches: Record<string, string>
}

export type QuestionFields = {
  questionType: QuestionType | null
  questionText: string
  paragraphText: string | null
  optionA: string | null
  optionB: string | null
  optionC: string | null
  optionD: string | null
  optionE: string | null
  correctOption: string | null
  correctOptions: string[] | null
  partialMarking: boolean | null
  numericalAnswer: Num
  numericalTolerance: Num
  matchData: MatchData | null
  positiveMarks: Num
  negativeMarks: Num
  explanation: string | null
  durationSeconds: number | null
}

export type TestQuestion = QuestionFields & {
  id: number
  subjectId: number | null
  sectionId: number | null
  testId: number
  orderIndex: number
}

export type BankQuestion = QuestionFields & {
  id: number
  subjectName: string | null
  tags: string[] | null
  examId: number | null
  sourceTestSeriesTitle: string | null
  sourceTestItemTitle: string | null
  alreadyImportedToSubject: boolean
  createdAt: string | null
}

export type ExamCategory = {
  id: number
  categoryName: string
  exams: { id: number; examName: string; fullName: string | null }[]
}

export const QUESTION_TYPES: { value: QuestionType; label: string }[] = [
  { value: "single_correct_mcq", label: "Single correct MCQ" },
  { value: "multiple_correct_mcq", label: "Multiple correct MCQ" },
  { value: "numerical", label: "Numerical" },
  { value: "match_the_following", label: "Match the following" },
  { value: "comprehension", label: "Comprehension" },
  { value: "assertion_reason", label: "Assertion and reason" },
]

export const typeLabel = (t: string | null) =>
  QUESTION_TYPES.find((q) => q.value === t)?.label ?? "Single correct MCQ"

export const stripHtml = (html: string | null | undefined, max = 120) => {
  const text = (html ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim()
  return text.length > max ? `${text.slice(0, max)}...` : text
}

export function correctAnswerText(q: QuestionFields) {
  switch (q.questionType) {
    case "multiple_correct_mcq":
      return (q.correctOptions ?? []).join(", ") || "-"
    case "numerical":
      return q.numericalAnswer == null
        ? "-"
        : `${q.numericalAnswer}${Number(q.numericalTolerance) ? ` (+/- ${q.numericalTolerance})` : ""}`
    case "match_the_following": {
      const m = q.matchData?.correctMatches ?? {}
      return (
        Object.entries(m)
          .map(
            ([l, r]) =>
              `${Number(l) + 1}-${String.fromCharCode(65 + Number(r))}`
          )
          .join(", ") || "-"
      )
    }
    default:
      return q.correctOption ?? "-"
  }
}

// POSTs with superjson meta so the server receives real Date objects for `dateKeys`.
export async function postWithDates<T>(
  path: string,
  body: Record<string, unknown>,
  dateKeys: string[]
): Promise<T> {
  const values: Record<string, ["Date"]> = {}
  const json: Record<string, unknown> = { ...body }
  for (const k of dateKeys) {
    const v = body[k]
    if (v instanceof Date) {
      json[k] = v.toISOString()
      values[k] = ["Date"]
    }
  }
  const payload = Object.keys(values).length
    ? { json, meta: { values } }
    : { json }
  const res = await fetch(`/api/teacher/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-teachapp": "1" },
    body: JSON.stringify(payload),
  })
  const text = await res.text()
  let data: unknown = null
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    throw new ClientApiError(`Unexpected response (${res.status})`, res.status)
  }
  const out = (data as { json?: unknown } | null)?.json ?? data
  const err = (out as { error?: unknown } | null)?.error
  if (!res.ok || err) {
    throw new ClientApiError(
      typeof err === "string" ? err : `Request failed (${res.status})`,
      res.status
    )
  }
  return out as T
}

export async function downloadTestPdf(
  testItemId: number,
  subjectId: number | undefined,
  name: string
) {
  const params = new URLSearchParams({ testItemId: String(testItemId) })
  if (subjectId != null) params.set("subjectId", String(subjectId))
  const res = await fetch(
    `/api/teacher/teacher/test-item/download-pdf?${params}`,
    { headers: { "x-teachapp": "1" } }
  )
  if (!res.ok) {
    let message = `Download failed (${res.status})`
    try {
      const data = JSON.parse(await res.text())
      message = (data?.json ?? data)?.error ?? message
    } catch {}
    throw new Error(message)
  }
  const url = URL.createObjectURL(await res.blob())
  const a = document.createElement("a")
  a.href = url
  a.download = `${name.replace(/[^\w-]+/g, "-")}.pdf`
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

const EDITOR_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
]

// Uploads an image for question HTML and returns its public URL.
export async function uploadEditorImage(file: File) {
  if (!EDITOR_IMAGE_TYPES.includes(file.type)) {
    throw new Error("Only JPEG, PNG, GIF and WebP images can be used.")
  }
  const res = await teacherApi<{
    uploadUrl: string
    headers: Record<string, string>
    url: string
  }>("teacher/editor-images/upload-url", {
    contentType: file.type,
    sizeBytes: file.size,
  })
  const put = await fetch(res.uploadUrl, {
    method: "PUT",
    headers: res.headers,
    body: file,
  })
  if (!put.ok) throw new Error(`Image upload failed (${put.status})`)
  return res.url
}

export function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ""
  let quoted = false
  const src = text.replace(/^﻿/, "")
  for (let i = 0; i < src.length; i++) {
    const c = src[i]
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') {
        cell += '"'
        i++
      } else if (c === '"') quoted = false
      else cell += c
    } else if (c === '"') quoted = true
    else if (c === ",") {
      row.push(cell)
      cell = ""
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++
      row.push(cell)
      rows.push(row)
      row = []
      cell = ""
    } else cell += c
  }
  if (cell !== "" || row.length) {
    row.push(cell)
    rows.push(row)
  }
  return rows.filter((r) => r.some((v) => v.trim() !== ""))
}

export const CSV_HEADER = [
  "Question_Type",
  "Paragraph_Text",
  "Question_Text",
  "Option_A",
  "Option_B",
  "Option_C",
  "Option_D",
  "Option_E",
  "Correct_Option",
  "Correct_Options",
  "Numerical_Answer",
  "Numerical_Tolerance",
  "Positive_Marks",
  "Negative_Marks",
  "Explanation",
]

const CSV_SAMPLE = [
  [
    "single_correct_mcq",
    "",
    "What is the capital of France?",
    "London",
    "Berlin",
    "Paris",
    "Madrid",
    "",
    "C",
    "",
    "",
    "",
    "4",
    "1",
    "Paris is the capital of France.",
  ],
  [
    "multiple_correct_mcq",
    "",
    "Which of the following are prime numbers?",
    "2",
    "4",
    "5",
    "9",
    "",
    "",
    "A,C",
    "",
    "",
    "4",
    "1",
    "2 and 5 are prime.",
  ],
  [
    "numerical",
    "",
    "What is the value of pi to 2 decimal places?",
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    "3.14",
    "0.01",
    "4",
    "0",
    "",
  ],
]

export function downloadCsvTemplate() {
  const csv = [CSV_HEADER, ...CSV_SAMPLE]
    .map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(","))
    .join("\n")
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }))
  const a = document.createElement("a")
  a.href = url
  a.download = "question-upload-template.csv"
  a.click()
  URL.revokeObjectURL(url)
}

export type ParsedRow = {
  row: number
  question?: Record<string, unknown>
  errors: string[]
}

// Mirrors the Testkart bulk upload template: one question per row.
export function parseQuestionCsv(text: string): ParsedRow[] {
  const rows = parseCsv(text)
  if (rows.length < 2) return []
  const header = rows[0].map((h) => h.trim().toLowerCase().replace(/_/g, ""))
  return rows.slice(1).map((cells, i) => {
    const get = (k: string) =>
      (cells[header.indexOf(k.toLowerCase().replace(/_/g, ""))] ?? "").trim()
    const errors: string[] = []
    const rawType = (get("Question_Type") || "single_correct_mcq").toLowerCase()
    const questionType = rawType.includes("multiple")
      ? "multiple_correct_mcq"
      : rawType.includes("numerical")
        ? "numerical"
        : rawType.includes("comprehension")
          ? "comprehension"
          : rawType.includes("assertion")
            ? "assertion_reason"
            : rawType.includes("single")
              ? "single_correct_mcq"
              : null
    if (!questionType)
      return { row: i + 2, errors: [`Invalid question type: ${rawType}`] }
    const questionText = get("Question_Text")
    const positiveMarks = parseFloat(get("Positive_Marks") || "4")
    const negativeMarks = parseFloat(get("Negative_Marks") || "0")
    if (questionText.length < 10)
      errors.push("Question text needs at least 10 characters")
    if (isNaN(positiveMarks)) errors.push("Positive marks must be a number")
    if (isNaN(negativeMarks)) errors.push("Negative marks must be a number")
    const q: Record<string, unknown> = {
      questionType,
      questionText,
      positiveMarks,
      negativeMarks,
      explanation: get("Explanation") || undefined,
    }
    if (questionType === "numerical") {
      const ans = parseFloat(get("Numerical_Answer"))
      const tol = parseFloat(get("Numerical_Tolerance") || "0")
      if (isNaN(ans)) errors.push("Numerical answer must be a number")
      if (isNaN(tol)) errors.push("Numerical tolerance must be a number")
      q.numericalAnswer = ans
      q.numericalTolerance = tol
    } else {
      for (const l of ["A", "B", "C", "D"]) {
        const v = get(`Option_${l}`)
        if (!v) errors.push(`Option ${l} is required`)
        q[`option${l}`] = v
      }
      if (get("Option_E")) q.optionE = get("Option_E")
      if (questionType === "multiple_correct_mcq") {
        const opts = get("Correct_Options")
          .split(",")
          .map((o) => o.trim().toUpperCase())
          .filter(Boolean)
        if (
          !opts.length ||
          opts.some((o) => !"ABCDE".includes(o) || o.length !== 1)
        )
          errors.push("Correct options must be letters A-E, e.g. A,C")
        q.correctOptions = opts
      } else {
        const opt = get("Correct_Option").toUpperCase()
        if (opt.length !== 1 || !"ABCDE".includes(opt))
          errors.push("Correct option must be A, B, C, D or E")
        q.correctOption = opt
      }
      if (questionType === "comprehension") {
        const p = get("Paragraph_Text")
        if (p.length < 10)
          errors.push("Paragraph text needs at least 10 characters")
        q.paragraphText = p
      }
    }
    return { row: i + 2, question: errors.length ? undefined : q, errors }
  })
}

export const loadExams = () =>
  teacherApi<{ categories: ExamCategory[] }>("exams/list").then((d) =>
    d.categories.flatMap((c) => c.exams)
  )
