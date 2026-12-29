// Pure product helpers, safe to import from client components.

export type Kind = "course" | "test" | "live" | "notes" | "bundle"
export const KINDS: Kind[] = ["course", "test", "live", "notes", "bundle"]

// Bundles and live tests are paid for on their own (Testkart's helpers/storeCheckoutPricing).
export function isCartKind(kind: Kind) {
  return kind === "test" || kind === "course" || kind === "notes"
}

export type Item = {
  id: number
  slug: string
  title: string
  description?: string | null
  thumbnailUrl?: string | null
  thumbnailImageUrl?: string | null
  price: number
  discountPrice?: number | null
  originalPrice?: number | null
  startTime?: string | null
  itemCount?: number
  examName?: string | null
  language?: string | null
  rating?: number | null
  reviewsCount?: number | null
  avgRating?: number | string | null
  ratingsCount?: number | null
  durationMinutes?: number | null
  totalQuestions?: number | null
  totalTests?: number | null
  pageCount?: number | null
  fileCount?: number | null
  category?: string | null
  subject?: string | null
  freeTestsCount?: number | null
  studentsEnrolled?: number | null
  totalPurchases?: number | null
}

export type Shelf = { kind: Kind; label: string; path: string; items: Item[] }

// Stands in for the exam name on items that have none.
export const OTHER_EXAMS = "Other exams"

export function effectivePrice(item: Item) {
  if (item.discountPrice != null && item.discountPrice < item.price)
    return item.discountPrice
  return item.price
}

export function rupees(n: number) {
  if (n === 0) return "Free"
  const digits = n % 1 ? 2 : 0
  return `₹${n.toLocaleString("en-IN", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}`
}

export function listPrice(item: Item) {
  return Math.max(item.originalPrice ?? 0, item.price)
}

export function savingPercent(item: Item) {
  const list = listPrice(item)
  const price = effectivePrice(item)
  if (!list || price >= list) return 0
  return Math.round(((list - price) / list) * 100)
}

function plural(n: number, one: string, many = `${one}s`) {
  return `${n.toLocaleString("en-IN")} ${n === 1 ? one : many}`
}

function hours(minutes: number) {
  if (minutes < 60) return plural(minutes, "minute")
  return plural(Math.round(minutes / 60), "hour")
}

export type Fact = { label: string; value: string }

// What a buyer gets, from whichever counts this kind of item carries.
export function factsOf(item: Item): Fact[] {
  const facts: Fact[] = []
  if (item.totalTests)
    facts.push({
      label: "Tests",
      value: plural(item.totalTests, "test"),
    })
  if (item.totalQuestions)
    facts.push({
      label: "Questions",
      value: plural(item.totalQuestions, "question"),
    })
  if (item.durationMinutes)
    facts.push({
      label: item.totalTests && item.totalTests > 1 ? "Total time" : "Duration",
      value: hours(item.durationMinutes),
    })
  if (item.pageCount)
    facts.push({ label: "Pages", value: plural(item.pageCount, "page") })
  if (item.fileCount && item.fileCount > 1)
    facts.push({ label: "Files", value: plural(item.fileCount, "file") })
  if (item.itemCount != null)
    facts.push({ label: "Included", value: plural(item.itemCount, "item") })
  if (item.language) facts.push({ label: "Language", value: item.language })
  return facts
}

// Learners who enrolled in a test series or bought a product.
export function learnersOf(item: Item) {
  return item.studentsEnrolled ?? item.totalPurchases ?? 0
}

// Tests a student can open before paying. Free items are wholly free already.
export function freeSampleOf(item: Item) {
  if (effectivePrice(item) === 0) return 0
  return item.freeTestsCount ?? 0
}

// Subjects arrive as a JSON array in a string, or occasionally as plain text.
export function subjectsOf(item: Item): string[] {
  const raw = item.subject?.trim()
  if (!raw) return []
  try {
    const parsed: unknown = JSON.parse(raw)
    if (Array.isArray(parsed))
      return parsed.filter(
        (s): s is string => typeof s === "string" && !!s.trim()
      )
  } catch {}
  return [raw]
}

// Items taught in more than one language list them together: "English, Hindi".
export function languagesOf(item: Item): string[] {
  return (item.language ?? "")
    .split(",")
    .map((l) => l.trim())
    .filter(Boolean)
}

// Each value the items carry and how many carry it, the most common first.
export function countValues(items: Item[], valuesOf: (i: Item) => string[]) {
  const counts = new Map<string, number>()
  for (const i of items)
    for (const v of new Set(valuesOf(i).map((v) => v.trim())))
      if (v) counts.set(v, (counts.get(v) ?? 0) + 1)
  return [...counts].sort((a, b) => b[1] - a[1])
}

export function ratingOf(item: Item) {
  const value = Number(item.rating ?? item.avgRating ?? 0)
  const count = item.reviewsCount ?? item.ratingsCount ?? 0
  if (!value || !count) return null
  return { value: value.toFixed(1), count }
}

// Some catalogue rows carry the literal string "undefined" for a missing description.
export function descriptionOf(item: Item) {
  const text = item.description?.trim()
  if (!text || text === "undefined" || text === "null") return null
  return text
}

// Where a student opens an item they have in their account.
export function learnHref(kind: Kind, item: Pick<Item, "id" | "slug">) {
  switch (kind) {
    case "test":
      return `/learn/test/${item.id}`
    case "course":
      return `/learn/course/${item.id}`
    case "notes":
      return `/learn/notes/${item.id}`
    case "live":
      return `/learn/live/${encodeURIComponent(item.slug)}`
    case "bundle":
      return "/learn/bundles"
  }
}

export const KIND_NOUN: Record<Kind, string> = {
  course: "course",
  test: "test series",
  live: "live test",
  notes: "study notes",
  bundle: "bundle",
}
