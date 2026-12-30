import { api } from "./api"
import { teacherTag } from "./catalog"
import { FRESH, query, readCatalog } from "./catalog-cache"
import { countView, loadDetails } from "./catalog-queries"
import type { Folder } from "./folders"
import type { Kind } from "./product"
import { getTestReviews, reviewsFrom, type Review } from "./reviews"

export type ContentRow = {
  title: string
  meta: string[]
  free?: boolean
  // The free test to open from this row; unset while it is still scheduled to open.
  startId?: number
  kind?: Kind
  slug?: string
  folderId?: number | null
  file?: NotesFile
  // The section of the notes this row is in, when the section holds several files.
  section?: string
}

// A file of study notes. Anyone can read its first `free` pages before buying. Id 0 is a note's
// only PDF.
export type NotesFile = { id: number; free: number; total: number | null }

// A text note anyone can read before buying.
export type FreeText = { id: number; title: string; content: string }

export type Details = {
  about: string | null
  learn: string[]
  requirements: string[]
  disclaimer: string | null
  languages: string[]
  accessMonths: number | null
  contents: { heading: string; rows: ContentRow[]; folders?: Folder[] } | null
  schedule: { label: string; value: string }[]
  freeTexts: FreeText[]
  reviews: Review[]
}

const EMPTY: Details = {
  about: null,
  learn: [],
  requirements: [],
  disclaimer: null,
  languages: [],
  accessMonths: null,
  contents: null,
  schedule: [],
  freeTexts: [],
  reviews: [],
}

type Raw = Record<string, unknown>

const ENDPOINT: Record<Kind, string> = {
  test: "tests/details",
  course: "courses/details",
  live: "live-tests/details",
  notes: "shop/details",
  bundle: "bundles/details",
}

const str = (v: unknown) =>
  typeof v === "string" && v.trim() && v.trim() !== "undefined"
    ? v.trim()
    : null
const num = (v: unknown) =>
  typeof v === "number" && Number.isFinite(v) ? v : null
const strings = (v: unknown) =>
  Array.isArray(v) ? v.map(str).filter((s): s is string => !!s) : []
const rows = (v: unknown) => (Array.isArray(v) ? (v as Raw[]) : [])

function count(n: number, one: string, many = `${one}s`) {
  return `${n.toLocaleString("en-IN")} ${n === 1 ? one : many}`
}

function minutes(n: number) {
  if (n < 60) return `${n} min`
  const h = Math.floor(n / 60)
  const m = n % 60
  return m ? `${h} h ${m} min` : `${h} h`
}

function megabytes(bytes: number) {
  return `${(bytes / 1_048_576).toFixed(bytes < 10_485_760 ? 1 : 0)} MB`
}

function when(iso: unknown) {
  const s = str(iso)
  if (!s) return null
  const d = new Date(s)
  if (Number.isNaN(d.getTime())) return null
  return d.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  })
}

function isAhead(iso: unknown) {
  const s = str(iso)
  return !!s && new Date(s).getTime() > Date.now()
}

export const BUNDLE_KIND: Record<string, Kind> = {
  test: "test",
  tests: "test",
  course: "course",
  courses: "course",
  live: "live",
  live_test: "live",
  product: "notes",
  products: "notes",
  note: "notes",
  notes: "notes",
}

function shared(root: Raw) {
  return {
    about: str(root.longDescription) ?? str(root.description),
    learn: strings(root.whatYouLearn),
    requirements: strings(root.requirements),
    disclaimer: str(root.disclaimer),
    languages: strings(root.languages),
    accessMonths: num(root.accessMonths),
  }
}

function fromTest(data: Raw): Details {
  const pkg = (data.package ?? {}) as Raw
  const tests = rows(data.items)
  return {
    ...EMPTY,
    ...shared(pkg),
    contents: tests.length
      ? {
          heading: `${count(tests.length, "test")} in this series`,
          folders: rows(data.folders) as Folder[],
          rows: tests.map((t) => ({
            title: str(t.title) ?? "Test",
            free: t.isFree === true,
            folderId: num(t.folderId),
            startId:
              t.isFree === true && !isAhead(t.scheduledDate)
                ? (num(t.id) ?? undefined)
                : undefined,
            meta: [
              num(t.totalQuestions)
                ? count(num(t.totalQuestions)!, "question")
                : null,
              num(t.durationMinutes) ? minutes(num(t.durationMinutes)!) : null,
              isAhead(t.scheduledDate)
                ? `Opens ${when(t.scheduledDate)}`
                : null,
            ].filter((m): m is string => !!m),
          })),
        }
      : null,
  }
}

function fromNotes(data: Raw): Details {
  const product = (data.product ?? {}) as Raw
  const files = rows(product.files)
  const sections = rows(product.sections)
  const texts = rows(product.texts)
  const fileRow = (f: Raw, title: string | null, written = 0): ContentRow => {
    const total = num(f.pageCount)
    const bytes = num(f.fileSizeBytes)
    return {
      title: title ?? str(f.title) ?? "File",
      meta: [
        total ? count(total, "page") : null,
        bytes ? megabytes(bytes) : null,
        written ? count(written, "text note") : null,
      ].filter((m): m is string => !!m),
      file: {
        id: Math.max(0, num(f.id) ?? 0),
        free: Math.max(0, num(f.previewPages) ?? 0),
        total,
      },
    }
  }
  const bySection = sections.flatMap((s): ContentRow[] => {
    const inside = files.filter((f) => f.sectionId === s.id)
    const written = texts.filter((t) => t.sectionId === s.id).length
    const title = str(s.title) ?? "Section"
    // The section's name says more than the file's, which is often just "File 1".
    if (inside.length === 1) return [fileRow(inside[0], title, written)]
    const own = inside.map((f) => ({ ...fileRow(f, null), section: title }))
    if (!written) return own
    const note = count(written, "text note")
    return own.length
      ? [...own, { title: note, meta: [], section: title }]
      : [{ title, meta: [note] }]
  })
  const loose = files
    .filter((f) => !sections.some((s) => s.id === f.sectionId))
    .map((f) => fileRow(f, null))
  const all = [...bySection, ...loose]
  return {
    ...EMPTY,
    ...shared(product),
    about: str(product.description) ?? str(product.shortDescription),
    contents: all.length ? { heading: "What's inside", rows: all } : null,
  }
}

function fromBundle(data: Raw): Details {
  const items = rows(data.items)
  return {
    ...EMPTY,
    ...shared(data),
    contents: items.length
      ? {
          heading: `${count(items.length, "item")} in this bundle`,
          rows: items.map((i) => ({
            title: str(i.title) ?? "Item",
            kind: BUNDLE_KIND[String(i.type)],
            slug: str(i.slug) ?? undefined,
            meta: [
              num(i.totalQuestions)
                ? count(num(i.totalQuestions)!, "question")
                : null,
              num(i.durationMinutes) ? minutes(num(i.durationMinutes)!) : null,
              num(i.price)
                ? `Worth ₹${num(i.price)!.toLocaleString("en-IN")}`
                : null,
            ].filter((m): m is string => !!m),
          })),
        }
      : null,
  }
}

function fromCourse(data: Raw): Details {
  const sections = rows(data.sections)
  return {
    ...EMPTY,
    ...shared(data),
    contents: sections.length
      ? {
          heading: `${count(sections.length, "chapter")} in this course`,
          rows: sections.map((s) => {
            const lessons = rows(s.lessons).length
            return {
              title: str(s.title) ?? "Chapter",
              meta: lessons ? [count(lessons, "lesson")] : [],
            }
          }),
        }
      : null,
  }
}

function fromLive(data: Raw): Details {
  const mock = (data.mockTestDetails ?? {}) as Raw
  const seats = num(data.maxSeats)
  const pool = num(data.totalPrizePool)
  const schedule = [
    { label: "Starts", value: when(data.startTime) },
    { label: "Ends", value: when(data.endTime) },
    { label: "Register by", value: when(data.registrationDeadline) },
    {
      label: "Paper",
      value:
        [
          num(mock.totalQuestions)
            ? count(num(mock.totalQuestions)!, "question")
            : null,
          num(mock.durationMinutes)
            ? minutes(num(mock.durationMinutes)!)
            : null,
        ]
          .filter(Boolean)
          .join(", ") || null,
    },
    { label: "Seats", value: seats ? seats.toLocaleString("en-IN") : null },
    {
      label: "Prize pool",
      value: data.hasPrizes && pool ? `₹${pool.toLocaleString("en-IN")}` : null,
    },
  ].filter((r): r is { label: string; value: string } => !!r.value)
  return {
    ...EMPTY,
    ...shared(data),
    about: str(data.description) ?? str(mock.description),
    schedule,
  }
}

const PARSE: Record<Kind, (data: Raw) => Details> = {
  test: fromTest,
  notes: fromNotes,
  bundle: fromBundle,
  course: fromCourse,
  live: fromLive,
}

export function readDetails(kind: Kind, slug: string, teacherSlug: string) {
  return readCatalog<Raw>(
    teacherSlug,
    `${kind}:${slug}`,
    FRESH.details,
    async () => {
      const data = await loadDetails(query, kind, slug)
      if (data)
        void countView(query, kind, data.id).catch((e) =>
          console.error("[views]", kind, e instanceof Error ? e.message : e)
        )
      return data
    },
    () =>
      api<Raw>(`${ENDPOINT[kind]}?slug=${encodeURIComponent(slug)}`, {
        revalidate: 300,
        tags: [teacherTag(teacherSlug)],
      })
  )
}

async function readFreeTexts(
  data: Raw,
  productId: number,
  teacherSlug: string
): Promise<FreeText[]> {
  const texts = rows(((data.product ?? {}) as Raw).texts).filter(
    (t) => t.isPreview === true
  )
  const read = await Promise.all(
    texts.map((t) =>
      api<FreeText>(`shop/note-text?productId=${productId}&textId=${t.id}`, {
        revalidate: 300,
        tags: [teacherTag(teacherSlug)],
      }).catch(() => null)
    )
  )
  return read.filter((t): t is FreeText => !!t)
}

// Fuller details than the catalogue carries. A failure leaves the page on catalogue data.
export async function getItemDetails(
  kind: Kind,
  item: { id: number; slug: string },
  teacherSlug: string
): Promise<Details> {
  const [details, testReviews] = await Promise.all([
    readDetails(kind, item.slug, teacherSlug)
      .then(async (data) => ({
        ...PARSE[kind](data),
        reviews: reviewsFrom(data.reviews),
        ...(kind === "notes" && {
          freeTexts: await readFreeTexts(data, item.id, teacherSlug),
        }),
      }))
      .catch((e) => {
        console.error(
          "[details]",
          kind,
          item.slug,
          e instanceof Error ? e.message : e
        )
        return EMPTY
      }),
    kind === "test"
      ? getTestReviews(item.id, teacherSlug)
      : Promise.resolve([]),
  ])
  return testReviews.length ? { ...details, reviews: testReviews } : details
}
