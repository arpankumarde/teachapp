import { api } from "./api"
import { FRESH, query, readCatalog } from "./catalog-cache"
import { loadTestReviews } from "./catalog-queries"
import { teacherTag } from "./catalog"
import type { Item } from "./product"

export type Review = {
  id: string
  rating: number
  text: string | null
  name: string
  date: string | null
  reply: string | null
  context: string | null
}

type Raw = Record<string, unknown>

const str = (v: unknown) =>
  typeof v === "string" && v.trim() ? v.trim() : null

// First name and last initial: enough to feel real without publishing full names.
function shortName(raw: string | null) {
  const parts = (raw ?? "").split(/\s+/).filter(Boolean)
  if (!parts.length) return "Student"
  const first =
    parts[0].charAt(0).toUpperCase() + parts[0].slice(1).toLowerCase()
  const last =
    parts.length > 1
      ? ` ${parts[parts.length - 1].charAt(0).toUpperCase()}.`
      : ""
  return first + last
}

export function reviewsFrom(list: unknown): Review[] {
  if (!Array.isArray(list)) return []
  return (list as Raw[])
    .map((r, i) => {
      const user = (r.user ?? r.student ?? {}) as Raw
      return {
        id: String(r.id ?? i),
        rating: Math.min(5, Math.max(0, Math.round(Number(r.rating) || 0))),
        text:
          str(r.reviewText) ?? str(r.comment) ?? str(r.review) ?? str(r.text),
        name: shortName(
          str(r.reviewerName) ??
            str(r.studentName) ??
            str(r.userName) ??
            str(r.name) ??
            str(user.name) ??
            str(user.displayName)
        ),
        date: str(r.createdAt),
        reply: str(r.teacherReply),
        context: str(r.testItemTitle),
      }
    })
    .filter((r) => r.rating > 0)
}

export async function getTestReviews(id: number, teacherSlug: string) {
  try {
    const reviews = await readCatalog<unknown>(
      teacherSlug,
      `reviews:${id}`,
      FRESH.reviews,
      () => loadTestReviews(query, id),
      async () =>
        (
          await api<{ reviews?: unknown }>(`reviews/list?mockTestId=${id}`, {
            revalidate: 600,
            tags: [teacherTag(teacherSlug)],
          })
        ).reviews ?? []
    )
    return reviewsFrom(reviews)
  } catch (e) {
    console.error("[reviews]", id, e instanceof Error ? e.message : e)
    return []
  }
}

export type RatingSummary = { average: number; count: number }

// Store-wide average, weighted by how many ratings each item has.
export function summaryOf(items: Item[]): RatingSummary | null {
  let total = 0
  let count = 0
  for (const i of items) {
    const value = Number(i.rating ?? i.avgRating ?? 0)
    const n = i.reviewsCount ?? i.ratingsCount ?? 0
    if (value && n) {
      total += value * n
      count += n
    }
  }
  return count ? { average: total / count, count } : null
}

// Below this many ratings an average says too little to put on show.
export const MIN_RATINGS = 5

const REVIEW_SOURCES = 40
const QUOTE_SOURCES = 20
const QUOTES = 3

export type StoreReview = Review & { item: Item }

// Reviews from the store's most-reviewed test series.
export async function getStoreReviews(
  tests: Item[],
  teacherSlug: string,
  limit = REVIEW_SOURCES
): Promise<StoreReview[]> {
  const sources = tests
    .filter((t) => (t.reviewsCount ?? 0) > 0)
    .sort((a, b) => (b.reviewsCount ?? 0) - (a.reviewsCount ?? 0))
    .slice(0, limit)
  const lists = await Promise.all(
    sources.map(async (item) =>
      (await getTestReviews(item.id, teacherSlug)).map((r) => ({ ...r, item }))
    )
  )
  return lists.flat()
}

// At least three words, so "Okkkkkkkk" is never picked as praise.
function quotable(text: string | null) {
  return !!text && text.length >= 20 && text.split(/\s+/).length >= 3
}

export function quotesFrom(reviews: StoreReview[]) {
  return reviews
    .filter((r) => r.rating >= 4 && quotable(r.text))
    .sort((a, b) => (b.text?.length ?? 0) - (a.text?.length ?? 0))
    .slice(0, QUOTES)
}

// Written praise for the home page.
export async function getStoreQuotes(tests: Item[], teacherSlug: string) {
  return quotesFrom(await getStoreReviews(tests, teacherSlug, QUOTE_SOURCES))
}
