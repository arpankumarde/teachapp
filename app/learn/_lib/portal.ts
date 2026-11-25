// Test portal data: question grouping, answers, and the saved-progress state
// in the same shape the web player saves (Floot helpers/testAttemptProgressState),
// so a test paused here resumes on testkart.in or the app and the other way round.

export type Letter = "A" | "B" | "C" | "D" | "E"
export const LETTERS: Letter[] = ["A", "B", "C", "D", "E"]

export type Answer =
  | { type: "single"; value: Letter }
  | { type: "multiple"; value: Letter[] }
  | { type: "numerical"; value: number }
  | { type: "match"; value: Record<string, string> }

export type Kind = Answer["type"]

export type RawQuestion = {
  id: number
  questionText: string
  questionType: string
  paragraphText?: string | null
  optionA?: string | null
  optionB?: string | null
  optionC?: string | null
  optionD?: string | null
  optionE?: string | null
  matchData?: { leftItems?: string[]; rightItems?: string[] } | null
  durationSeconds?: number | null
  positiveMarks?: number | string | null
  negativeMarks?: number | string | null
  subjectId: number | null
  subjectName: string | null
  subjectOrderIndex: number | null
  subjectDurationMinutes: number | null
  subjectMaxAttemptsAllowed: number | null
  sectionId: number | null
  sectionName: string | null
  sectionOrderIndex: number | null
  sectionMaxAttemptsAllowed: number | null
}

export type Question = RawQuestion & {
  kind: Kind
  letters: Letter[]
  sectionKey: number
}

export type SectionGroup = {
  key: number
  name: string | null
  maxAttempts: number | null
  ids: number[]
}

export type Subject = {
  name: string
  order: number
  durationMinutes: number
  maxAttempts: number | null
  sections: SectionGroup[]
  questions: Question[]
}

export type ProgressState = {
  v: 1
  answers: [number, Answer][]
  currentQuestionId: number | null
  markedForReview: number[]
  visitedQuestionIds: number[]
  timeRemaining: number
  subjectTimerStates: Record<string, { remaining: number; submitted: boolean }>
  activeSubjectName: string
  expiredQuestionIds: number[]
  questionTimerSeconds: number | null
}

export function kindOf(questionType: string): Kind {
  switch (questionType) {
    case "multiple_correct_mcq":
      return "multiple"
    case "numerical":
      return "numerical"
    case "match_the_following":
      return "match"
    default:
      return "single"
  }
}

export function groupQuestions(raw: RawQuestion[]): Subject[] {
  const subjects = new Map<number, Subject>()
  for (const r of raw) {
    const subjectKey = r.subjectId ?? 0
    let subject = subjects.get(subjectKey)
    if (!subject) {
      subject = {
        name: r.subjectName || "General",
        order: r.subjectOrderIndex ?? 0,
        durationMinutes: r.subjectDurationMinutes ?? 0,
        maxAttempts: r.subjectMaxAttemptsAllowed ?? null,
        sections: [],
        questions: [],
      }
      subjects.set(subjectKey, subject)
    }
    const sectionKey = r.sectionId ?? 0
    let section = subject.sections.find((s) => s.key === sectionKey)
    if (!section) {
      section = {
        key: sectionKey,
        name: r.sectionName,
        maxAttempts: r.sectionMaxAttemptsAllowed ?? null,
        ids: [],
      }
      subject.sections.push(section)
    }
    section.ids.push(r.id)
    subject.questions.push({
      ...r,
      kind: kindOf(r.questionType),
      letters: LETTERS.filter((l) => r[`option${l}`]),
      sectionKey,
    })
  }

  const sectionOrder = (q: Question) => q.sectionOrderIndex ?? 0
  return [...subjects.values()]
    .sort((a, b) => a.order - b.order)
    .map((s) => {
      const order = new Map(
        s.questions.map((q) => [q.sectionKey, sectionOrder(q)])
      )
      const sections = [...s.sections].sort(
        (a, b) => (order.get(a.key) ?? 0) - (order.get(b.key) ?? 0)
      )
      const rank = new Map(sections.map((sec, i) => [sec.key, i]))
      const questions = s.questions
        .map((q, i) => ({ q, i }))
        .sort(
          (a, b) =>
            (rank.get(a.q.sectionKey) ?? 0) - (rank.get(b.q.sectionKey) ?? 0) ||
            a.i - b.i
        )
        .map((x) => x.q)
      return { ...s, sections, questions }
    })
}

export function isAnswered(a: Answer | undefined) {
  if (!a) return false
  if (a.type === "multiple") return a.value.length > 0
  if (a.type === "match") return Object.keys(a.value).length > 0
  if (a.type === "numerical") return Number.isFinite(a.value)
  return true
}

export function toSubmitAnswers(
  answers: Record<number, Answer>,
  ids: Set<number>
) {
  const out = []
  for (const [key, a] of Object.entries(answers)) {
    const questionId = Number(key)
    if (!ids.has(questionId) || !isAnswered(a)) continue
    if (a.type === "single")
      out.push({ questionId, answerType: "single", selectedOption: a.value })
    else if (a.type === "multiple")
      out.push({ questionId, answerType: "multiple", selectedOptions: a.value })
    else if (a.type === "numerical")
      out.push({
        questionId,
        answerType: "numerical",
        numericalAnswer: a.value,
      })
    else out.push({ questionId, answerType: "match", matchAnswers: a.value })
  }
  return out
}

// The server caps match keys and values at 200 characters.
export function savable(a: Answer) {
  if (!isAnswered(a)) return false
  if (a.type !== "match") return true
  return Object.entries(a.value).every(
    ([k, v]) => k.length <= 200 && v.length <= 200
  )
}

export function parseState(raw: unknown): ProgressState | null {
  let value = raw
  if (typeof value === "string") {
    try {
      value = JSON.parse(value)
    } catch {
      return null
    }
  }
  if (!value || typeof value !== "object") return null
  const s = value as ProgressState
  if (s.v !== 1 || !Array.isArray(s.answers)) return null
  return s
}

export const secs = (n: number) =>
  Math.min(30 * 24 * 3600, Math.max(0, Math.round(n)))

export function clock(totalSeconds: number) {
  const t = Math.max(0, Math.floor(totalSeconds))
  const h = Math.floor(t / 3600)
  const m = Math.floor((t % 3600) / 60)
  const s = t % 60
  const mm = String(m).padStart(2, "0")
  const ss = String(s).padStart(2, "0")
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`
}
