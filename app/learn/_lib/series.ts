import { studentApi } from "@/lib/client"
import type { Scope } from "./scope"

type Series = { id: number; hasReviewed: boolean }

// Whether the student has a whole series, or only opened a free test inside it.
// Null when that cannot be read, which is treated as having it.
export async function readSeries(
  seriesId: number
): Promise<{ owned: boolean | null; hasReviewed: boolean }> {
  try {
    const res = await studentApi<{ enrolledTests: Series[] }>(
      "student/enrolled-tests"
    )
    const series = res.enrolledTests.find((t) => t.id === seriesId)
    return { owned: !!series, hasReviewed: series?.hasReviewed ?? false }
  } catch {
    return { owned: null, hasReviewed: false }
  }
}

export async function hasSeries(seriesId: number) {
  return (await readSeries(seriesId)).owned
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
