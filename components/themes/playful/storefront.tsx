import { Search, Star } from "lucide-react"
import Link from "next/link"
import { imageOf } from "@/components/site/product"
import { CONTAINER } from "@/components/site/shell"
import type { Tone } from "@/components/site/tone"
import { buttonVariants } from "@/components/ui/button"
import {
  countValues,
  languagesOf,
  learnersOf,
  OTHER_EXAMS,
  subjectsOf,
  type Item,
  type Kind,
  type Shelf,
} from "@/lib/product"
import { cn, unbroken } from "@/lib/utils"
import type { HomeData } from "../home-data"
import { Blobs, Squiggle } from "./art"
import { LeadBlock, SideBlock } from "./hero-card"
import { HeroSelect, type HeroFilter } from "./hero-filters"
import { PALETTE } from "./tones"

type Display = { item: Item; kind: Kind }

const FEATURED = 4
// Exams and subjects named above the headline; the rest are on the about page.
const SUBJECTS = 2
// A first sentence shorter than this is too slight to stand alone as the headline.
const SHORT_HEADLINE = 25
// Longer headlines are set smaller, so the card keeps about the same height.
const LONG_HEADLINE = 70
const SIDE_TONES: Tone[] = ["bundle", "course", "free"]

// A mix: the most popular product of each section in turn, those with artwork first.
function featuredFrom(shelves: Shelf[]): Display[] {
  const queues = shelves.map((s) =>
    s.items
      .map((item) => ({ item, kind: s.kind }))
      .sort(
        (a, b) =>
          Number(!!imageOf(b.item)) - Number(!!imageOf(a.item)) ||
          learnersOf(b.item) - learnersOf(a.item)
      )
  )
  const picked: Display[] = []
  for (let i = 0; picked.length < FEATURED; i++) {
    const row = queues.flatMap((q) => (q[i] ? [q[i]] : []))
    if (!row.length) break
    picked.push(...row)
  }
  return picked.slice(0, FEATURED)
}

// The dropdowns beside the search, named as /shop reads them from the address. One
// is offered only when choosing from it would narrow the store down.
function filtersOf(shelves: Shelf[]): HeroFilter[] {
  const items = shelves.flatMap((s) => s.items)
  const all = [
    {
      name: "exam" as const,
      all: "All exams",
      options: countValues(items, (i) =>
        i.examName && i.examName !== OTHER_EXAMS ? [i.examName] : []
      ),
    },
    {
      name: "subject" as const,
      all: "All subjects",
      options: countValues(items, subjectsOf),
    },
    {
      name: "language" as const,
      all: "All languages",
      options: countValues(items, languagesOf),
    },
  ]
  return all
    .filter(
      ({ options }) =>
        options.length > 1 || (options[0]?.[1] ?? items.length) < items.length
    )
    .map((f) => ({ ...f, options: f.options.map(([value]) => value) }))
}

// The tagline's first sentence is the headline, and the rest sits under it.
function headlineOf(tagline: string | null, name: string) {
  const text = tagline?.trim()
  if (!text) return { headline: `Learn with ${name}`, rest: "" }
  const parts = text.match(/^([^]+?[.!?।])\s+([^]+)$/)
  return parts && parts[1].length >= SHORT_HEADLINE
    ? { headline: parts[1], rest: parts[2] }
    : { headline: text, rest: "" }
}

// The top of the store: what students get here, a search with filters and a few
// numbers, with the
// lead product beside it and three more below. The header already carries the
// store's name, so it is not set again.
export function Storefront({
  store,
  shelves,
  stats,
  subjects,
}: Pick<HomeData, "store" | "shelves" | "stats" | "subjects">) {
  const [lead, ...rest] = featuredFrom(shelves)
  const { headline, rest: more } = headlineOf(store.tagline, store.name)
  const hidden = subjects.length - SUBJECTS
  const filters = filtersOf(shelves)
  // The subject dropdown names them already.
  const chips = filters.some((f) => f.name === "subject") ? [] : subjects
  return (
    <section
      aria-labelledby="store-heading"
      className={cn(CONTAINER, "grid gap-3 pt-3 sm:gap-4 sm:pt-6")}
    >
      <div className="grid gap-3 sm:gap-4 lg:grid-cols-[minmax(0,1.42fr)_minmax(0,1fr)]">
        <div
          className={cn(
            "relative isolate flex flex-col justify-center gap-4 overflow-hidden rounded-3xl bg-paper-test p-5 sm:rounded-[2rem] sm:p-6 lg:px-8",
            PALETTE.test
          )}
        >
          <Blobs />

          {chips.length > 0 && (
            <ul
              aria-label="Exams and subjects"
              className="relative flex flex-wrap gap-1.5 text-xs font-semibold text-paper-test-ink sm:gap-2 sm:text-[0.8125rem]"
            >
              {chips.slice(0, SUBJECTS).map((s) => (
                <li
                  key={s}
                  className="rounded-full bg-card px-3 py-1 wrap-anywhere"
                >
                  {s}
                </li>
              ))}
              {hidden > 0 && (
                <li>
                  <Link
                    href="/about"
                    className="border-paper-test-edge/60 block rounded-full border px-3 py-[3px] outline-none hover:bg-card focus-visible:ring-3 focus-visible:ring-ring/40"
                  >
                    +{hidden} more
                  </Link>
                </li>
              )}
            </ul>
          )}

          <div className="relative">
            <h1
              id="store-heading"
              className={cn(
                "line-clamp-5 pb-0.5 font-extrabold tracking-[-0.035em] text-balance wrap-anywhere",
                headline.length > LONG_HEADLINE
                  ? "text-[1.375rem] sm:text-[clamp(1.5rem,2.2vw,1.875rem)]"
                  : "text-[1.75rem] sm:text-[clamp(1.75rem,2.6vw,2.25rem)]",
                "leading-[1.15]"
              )}
            >
              <span className="sr-only">{store.name}: </span>
              {unbroken(headline)}
            </h1>
            <Squiggle className="mt-1" />
            {more && (
              <p className="mt-3 line-clamp-3 max-w-xl text-[0.9375rem] leading-relaxed text-pretty sm:text-base">
                {unbroken(more)}
              </p>
            )}
            <form
              action="/shop"
              role="search"
              className="relative mt-4 rounded-[1.375rem] bg-card p-2 shadow-[0_14px_24px_-20px_rgb(64_51_38/0.6)]"
            >
              <div className="flex items-center gap-2">
                <label htmlFor="store-search" className="sr-only">
                  Search this store
                </label>
                <div className="relative min-w-0 flex-1">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3 size-4.5 -translate-y-1/2 text-muted-foreground"
                    aria-hidden
                  />
                  <input
                    id="store-search"
                    name="q"
                    type="search"
                    maxLength={100}
                    placeholder="Search this store"
                    className="focus-visible:ring-paper-test-edge/40 h-11 w-full rounded-xl bg-transparent ps-10 pe-3 text-base outline-none placeholder:text-muted-foreground focus-visible:ring-3"
                  />
                </div>
                <button
                  type="submit"
                  className={cn(
                    buttonVariants({ size: "lg" }),
                    "h-11 rounded-xl px-6 max-sm:w-11 max-sm:px-0"
                  )}
                >
                  <Search className="sm:hidden" aria-hidden />
                  <span className="max-sm:sr-only">Search</span>
                </button>
              </div>
              {filters.length > 0 && (
                <div className="mt-2 grid grid-cols-2 gap-2 border-t pt-2 sm:flex">
                  {filters.map((f, n) => (
                    <div
                      key={f.name}
                      className={cn(
                        "min-w-0 sm:flex-1",
                        // An odd one out takes its whole row on a phone.
                        n === filters.length - 1 &&
                          filters.length % 2 === 1 &&
                          "max-sm:col-span-2"
                      )}
                    >
                      <HeroSelect {...f} />
                    </div>
                  ))}
                </div>
              )}
            </form>
          </div>

          {stats.length > 0 && (
            <dl className="border-paper-test-edge/40 relative grid grid-cols-2 gap-x-4 gap-y-3 border-t pt-4 sm:flex sm:flex-wrap sm:gap-x-0">
              {stats.map(({ value, label, star }) => (
                <div
                  key={label}
                  className="border-paper-test-edge/40 flex flex-col-reverse justify-end sm:border-s sm:px-7 sm:first:border-s-0 sm:first:ps-0"
                >
                  <dt className="text-xs font-medium text-paper-test-ink sm:text-[0.8125rem]">
                    {label}
                  </dt>
                  <dd className="flex items-center gap-1.5 font-heading text-xl font-extrabold tracking-tight tabular-nums sm:text-2xl">
                    {value}
                    {star && (
                      <Star
                        className="size-4.5 fill-star text-star"
                        aria-label="average rating"
                      />
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </div>

        {lead && <LeadBlock {...lead} tone="notes" />}
      </div>

      {rest.length > 0 && (
        <ul
          aria-label="More featured products"
          className="grid gap-3 sm:auto-cols-fr sm:grid-flow-col sm:gap-4"
        >
          {rest.map(({ item, kind }, n) => (
            <li key={`${kind}-${item.id}`} className="min-w-0">
              <SideBlock item={item} kind={kind} tone={SIDE_TONES[n]} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
