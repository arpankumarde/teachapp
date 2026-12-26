import { studentApi } from "@/lib/client"

type Request =
  | { action: "ids" }
  | { action: "set"; id: number; saved: boolean }
  | { action: "list"; exam: string; page: number }

export type SavedQuestion = {
  id: number
  questionText: string
  questionType: string
  paragraphText: string | null
  optionA: string | null
  optionB: string | null
  optionC: string | null
  optionD: string | null
  optionE: string | null
  matchData: { correctMatches?: Record<string, string> } | null
  correctOption: string | null
  correctOptions: string[] | null
  numericalAnswer: number | string | null
  explanation: string | null
  series: string
  paper: string
}

export function savedQuestions<T = unknown>(body: Request) {
  return studentApi<T>("student/saved-questions", body, { plain: true })
}

type Page = { rows: SavedQuestion[]; more: boolean }

const AT_LEAST = 10

// Testkart lists what a student saved in every teacher's tests. This reads on until it has a
// screenful from this store's series, and returns where to carry on, or null at the end.
export async function readSaved(titles: Set<string>, from: number) {
  const rows: SavedQuestion[] = []
  for (let page = from; ; page++) {
    const res = await savedQuestions<Page>({ action: "list", exam: "", page })
    rows.push(...res.rows.filter((r) => titles.has(r.series)))
    if (!res.more) return { rows, next: null }
    if (rows.length >= AT_LEAST) return { rows, next: page + 1 }
  }
}
