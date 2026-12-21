import { studentApi } from "@/lib/client"
import type { Scope } from "./scope"

// Whether the student has a whole series, or only opened a free test inside it.
// Null when that cannot be read, which is treated as having it.
export async function hasSeries(seriesId: number): Promise<boolean | null> {
  try {
    const res = await studentApi<{ enrolledTests: { id: number }[] }>(
      "student/enrolled-tests"
    )
    return res.enrolledTests.some((t) => t.id === seriesId)
  } catch {
    return null
  }
}

export function storeSeriesHref(scope: Scope, seriesId: number) {
  const series = scope.series.find((s) => s.id === seriesId)
  return series ? `/test/${encodeURIComponent(series.slug)}` : null
}

export function seriesBackHref(
  scope: Scope,
  seriesId: number,
  owned: boolean | null
) {
  if (owned !== false) return `/learn/test/${seriesId}`
  return storeSeriesHref(scope, seriesId) ?? "/learn/tests"
}
