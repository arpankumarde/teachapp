"use client"

import { Search, X } from "lucide-react"
import Link from "next/link"
import { useId, useMemo, useState } from "react"
import {
  effectivePrice,
  freeSampleOf,
  learnersOf,
  OTHER_EXAMS,
  ratingOf,
  subjectsOf,
  type Item,
  type Shelf,
} from "@/lib/product"
import { cn } from "@/lib/utils"
import { Bubble } from "./bubbles"
import { ProductCard } from "./product"
import { SectionBadge } from "./section-icon"

const SORTS = {
  recommended: "Recommended",
  popular: "Most enrolled",
  "price-asc": "Price, lowest first",
  "price-desc": "Price, highest first",
  rating: "Highest rated",
} as const

type Sort = keyof typeof SORTS

function sortItems(items: Item[], sort: Sort) {
  if (sort === "recommended") return items
  const copy = [...items]
  if (sort === "popular") copy.sort((a, b) => learnersOf(b) - learnersOf(a))
  if (sort === "price-asc")
    copy.sort((a, b) => effectivePrice(a) - effectivePrice(b))
  if (sort === "price-desc")
    copy.sort((a, b) => effectivePrice(b) - effectivePrice(a))
  if (sort === "rating")
    copy.sort(
      (a, b) =>
        Number(ratingOf(b)?.value ?? 0) - Number(ratingOf(a)?.value ?? 0)
    )
  return copy
}

function countBy(items: Item[], key: (i: Item) => string | null | undefined) {
  const counts = new Map<string, number>()
  for (const i of items) {
    const k = key(i)
    if (k) counts.set(k, (counts.get(k) ?? 0) + 1)
  }
  return [...counts].sort((a, b) => b[1] - a[1])
}

function matches(item: Item, query: string) {
  const haystack = [
    item.title,
    item.examName,
    item.category,
    ...subjectsOf(item),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase()
  return query
    .toLowerCase()
    .split(/\s+/)
    .every((word) => haystack.includes(word))
}

// One shelf shows a plain grid; several get a heading each, linking to their own page.
export function Catalogue({
  shelves,
  sortable = false,
  initialExam = null,
}: {
  shelves: Shelf[]
  sortable?: boolean
  // From the address, so the home page can link straight to one exam.
  initialExam?: string | null
}) {
  const [query, setQuery] = useState("")
  const [exam, setExam] = useState<string | null>(() => {
    const names = new Set(
      shelves.flatMap((s) => s.items.map((i) => i.examName || OTHER_EXAMS))
    )
    return initialExam && names.size > 1 && names.has(initialExam)
      ? initialExam
      : null
  })
  const [language, setLanguage] = useState<string | null>(null)
  const [tryFree, setTryFree] = useState(false)
  const [sort, setSort] = useState<Sort>("recommended")
  const sortId = useId()
  const searchId = useId()

  const all = useMemo(() => shelves.flatMap((s) => s.items), [shelves])
  const exams = useMemo(
    () =>
      countBy(all, (i) => i.examName || OTHER_EXAMS).sort(
        ([a], [b]) => Number(a === OTHER_EXAMS) - Number(b === OTHER_EXAMS)
      ),
    [all]
  )
  const languages = useMemo(() => countBy(all, (i) => i.language), [all])
  const canTryFree = useMemo(
    () =>
      all.some((i) => effectivePrice(i) === 0 || freeSampleOf(i) > 0) &&
      all.some((i) => effectivePrice(i) > 0),
    [all]
  )

  const q = query.trim()
  const keep = (i: Item) =>
    (!q || matches(i, q)) &&
    (!exam || (i.examName || OTHER_EXAMS) === exam) &&
    (!language || i.language === language) &&
    (!tryFree || effectivePrice(i) === 0 || freeSampleOf(i) > 0)

  const total = all.length
  const visible = shelves
    .map((s) => ({ ...s, items: sortItems(s.items.filter(keep), sort) }))
    .filter((s) => s.items.length > 0)
  const shown = visible.reduce((n, s) => n + s.items.length, 0)
  const filtered = !!(q || exam || language || tryFree)
  const single = shelves.length === 1
  const controls = sortable && total > 3

  function reset() {
    setQuery("")
    setExam(null)
    setLanguage(null)
    setTryFree(false)
  }

  return (
    <div className="flex flex-col gap-8">
      {(controls || exams.length > 1) && (
        <div className="flex flex-col gap-4 border-b pb-6">
          {controls && (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <label htmlFor={searchId} className="sr-only">
                  Search
                </label>
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden
                />
                <input
                  id={searchId}
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search by title, exam or subject"
                  className="h-11 w-full rounded-lg border border-input bg-background ps-9 pe-3 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"
                />
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <label htmlFor={sortId} className="text-base font-semibold">
                  Sort
                </label>
                <select
                  id={sortId}
                  value={sort}
                  onChange={(e) => setSort(e.target.value as Sort)}
                  className="h-11 flex-1 rounded-lg border border-input bg-background px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 sm:flex-none"
                >
                  {Object.entries(SORTS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {exams.length > 1 && (
            <FilterRow label="Exam">
              <Chip
                label="All"
                count={total}
                active={exam === null}
                onClick={() => setExam(null)}
              />
              {exams.map(([name, count]) => (
                <Chip
                  key={name}
                  label={name}
                  count={count}
                  active={exam === name}
                  onClick={() => setExam(exam === name ? null : name)}
                />
              ))}
            </FilterRow>
          )}

          {(languages.length > 1 || canTryFree) && (
            <div className="flex flex-col gap-4 lg:flex-row lg:gap-10">
              {languages.length > 1 && (
                <FilterRow label="Language">
                  {languages.map(([name, count]) => (
                    <Chip
                      key={name}
                      label={name}
                      count={count}
                      active={language === name}
                      onClick={() =>
                        setLanguage(language === name ? null : name)
                      }
                    />
                  ))}
                </FilterRow>
              )}
              {canTryFree && (
                <FilterRow label="Price">
                  <Chip
                    label="Free or free tests inside"
                    active={tryFree}
                    onClick={() => setTryFree(!tryFree)}
                  />
                </FilterRow>
              )}
            </div>
          )}
        </div>
      )}

      {(controls || filtered) && (
        <div
          className="-mt-3 flex items-center gap-3 text-base"
          aria-live="polite"
        >
          <span className="font-medium">
            {filtered
              ? `Showing ${shown} of ${total}`
              : `${total} ${total === 1 ? "product" : "products"}`}
          </span>
          {filtered && (
            <button
              type="button"
              onClick={reset}
              className="inline-flex items-center gap-1 rounded-sm font-semibold text-primary outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/40"
            >
              <X className="size-3.5" aria-hidden />
              Clear filters
            </button>
          )}
        </div>
      )}

      {shown === 0 ? (
        <div className="rounded-lg bg-tint px-6 py-12 text-center">
          <p className="text-lg font-semibold">Nothing matches these filters</p>
          <p className="mt-1 text-muted-foreground">
            Try another search, or clear the filters to see everything.
          </p>
          <button
            type="button"
            onClick={reset}
            className="mt-5 inline-flex h-11 items-center rounded-lg bg-primary px-5 text-base font-semibold text-primary-foreground outline-none hover:bg-primary-hover focus-visible:ring-3 focus-visible:ring-ring/40"
          >
            Clear filters
          </button>
        </div>
      ) : (
        visible.map((s) => (
          <section
            key={s.kind}
            aria-labelledby={single ? undefined : `shelf-${s.kind}`}
            aria-label={single ? s.label : undefined}
            className="flex flex-col gap-4"
          >
            {!single && (
              <div className="flex items-center gap-3">
                <SectionBadge kind={s.kind} />
                <h2
                  id={`shelf-${s.kind}`}
                  className="text-2xl font-bold tracking-[-0.01em] sm:text-[1.75rem]"
                >
                  {s.label}
                </h2>
                <span className="text-lg text-muted-foreground tabular-nums">
                  {s.items.length}
                </span>
                <Link
                  href={`/${s.path}`}
                  className="ms-auto rounded-sm text-base font-semibold text-primary outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/40"
                >
                  All {s.label.toLowerCase()}
                </Link>
              </div>
            )}
            <ProductGrid items={s.items} kind={s.kind} />
          </section>
        ))
      )}
    </div>
  )
}

export function ProductGrid({
  items,
  kind,
}: {
  items: Item[]
  kind: Shelf["kind"]
}) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
      {items.map((item) => (
        <ProductCard key={item.id} item={item} kind={kind} />
      ))}
    </div>
  )
}

function FilterRow({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  const id = useId()
  return (
    <div className="flex min-w-0 items-center gap-3 sm:gap-4">
      <span id={id} className="shrink-0 text-base font-semibold sm:w-20">
        {label}
      </span>
      <div
        role="group"
        aria-labelledby={id}
        className="flex min-w-0 [scrollbar-width:none] gap-2 overflow-x-auto max-sm:-my-1 max-sm:py-1 sm:flex-wrap"
      >
        {children}
      </div>
    </div>
  )
}

function Chip({
  label,
  count,
  active,
  onClick,
}: {
  label: string
  count?: number
  active: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "inline-flex h-10 shrink-0 items-center gap-2 rounded-full border ps-2.5 pe-3.5 text-[0.9375rem] font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/40",
        active
          ? "border-primary bg-accent text-accent-foreground"
          : "bg-background hover:border-input"
      )}
    >
      <Bubble filled={active} className="size-4" />
      {label}
      {count != null && (
        <span className="text-sm text-muted-foreground tabular-nums">
          {count}
        </span>
      )}
    </button>
  )
}
