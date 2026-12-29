"use client"

import {
  ArrowUpDown,
  BookOpen,
  ChevronDown,
  Languages,
  Search,
  X,
  type LucideIcon,
} from "lucide-react"
import Link from "next/link"
import { usePathname, useSearchParams } from "next/navigation"
import { useId, useMemo, useRef, useState } from "react"
import { PAGE_SIZE, pageCount, readPage } from "@/lib/paging"
import {
  countValues,
  effectivePrice,
  freeSampleOf,
  languagesOf,
  learnersOf,
  OTHER_EXAMS,
  ratingOf,
  subjectsOf,
  type Item,
  type Shelf,
} from "@/lib/product"
import { buttonVariants } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"
import { Bubble } from "./bubbles"
import { Pager } from "./pager"
import { ProductCard } from "./product-card"
import { SectionBadge } from "./section-icon"

const SORTS = {
  recommended: "Recommended",
  popular: "Most enrolled",
  "price-asc": "Price, lowest first",
  "price-desc": "Price, highest first",
  rating: "Highest rated",
} as const

type Sort = keyof typeof SORTS

// Longer lists of exams are cut to the biggest few, with a button for the rest.
const EXAMS_SHOWN = 4
const EXAMS_FOLD_FROM = 7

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
  initialSubject = null,
  initialLanguage = null,
  initialQuery = "",
}: {
  shelves: Shelf[]
  sortable?: boolean
  // From the address, so the home page can link straight to one exam.
  initialExam?: string | null
  initialSubject?: string | null
  initialLanguage?: string | null
  // From the address too: the store-wide search lands on /shop?q=...
  initialQuery?: string
}) {
  const [query, setQuery] = useState(initialQuery)
  const [exam, setExam] = useState<string | null>(() => {
    const names = new Set(
      shelves.flatMap((s) => s.items.map((i) => i.examName || OTHER_EXAMS))
    )
    return initialExam && names.size > 1 && names.has(initialExam)
      ? initialExam
      : null
  })
  const [subject, setSubject] = useState<string | null>(() =>
    shelves.some((s) =>
      s.items.some((i) =>
        subjectsOf(i).some((v) => v.trim() === initialSubject)
      )
    )
      ? initialSubject
      : null
  )
  const [language, setLanguage] = useState<string | null>(() =>
    shelves.some((s) =>
      s.items.some((i) => languagesOf(i).includes(initialLanguage ?? ""))
    )
      ? initialLanguage
      : null
  )
  const [tryFree, setTryFree] = useState(false)
  const [allExams, setAllExams] = useState(false)
  const [sort, setSort] = useState<Sort>("recommended")
  const searchId = useId()
  // The page lives in the address, so coming back from a product returns to it.
  const pathname = usePathname()
  const params = useSearchParams()
  const results = useRef<HTMLDivElement>(null)

  const all = useMemo(() => shelves.flatMap((s) => s.items), [shelves])
  const exams = useMemo(
    () =>
      countBy(all, (i) => i.examName || OTHER_EXAMS).sort(
        ([a], [b]) => Number(a === OTHER_EXAMS) - Number(b === OTHER_EXAMS)
      ),
    [all]
  )
  const subjects = useMemo(() => countValues(all, subjectsOf), [all])
  const languages = useMemo(() => countValues(all, languagesOf), [all])
  const canTryFree = useMemo(
    () =>
      all.some((i) => effectivePrice(i) === 0 || freeSampleOf(i) > 0) &&
      all.some((i) => effectivePrice(i) > 0),
    [all]
  )

  const foldable = exams.length >= EXAMS_FOLD_FROM
  const unfolded = foldable && allExams
  // The chosen exam always shows, taking the last place if it is not one of the biggest.
  const biggest = exams.slice(0, EXAMS_SHOWN)
  const chosen = exams.find(([name]) => name === exam)
  const examChips =
    !foldable || allExams
      ? exams
      : chosen && !biggest.includes(chosen)
        ? [...biggest.slice(0, -1), chosen]
        : biggest

  function hrefOf(page: number) {
    const next = new URLSearchParams(params)
    if (page > 1) next.set("page", String(page))
    else next.delete("page")
    const search = next.toString()
    return search ? `${pathname}?${search}` : pathname
  }

  // Every item is already here, so changing page needs no trip to the server.
  function goToPage(page: number) {
    window.history.pushState(null, "", hrefOf(page))
    results.current?.focus({ preventScroll: true })
    results.current?.scrollIntoView()
  }

  // A new search, filter or order starts again from the first page.
  function toFirstPage() {
    if (params.has("page")) window.history.replaceState(null, "", hrefOf(1))
  }

  function pickExam(name: string | null) {
    toFirstPage()
    setExam(name)
    setAllExams(false)
  }

  const q = query.trim()
  const keep = (i: Item) =>
    (!q || matches(i, q)) &&
    (!exam || (i.examName || OTHER_EXAMS) === exam) &&
    (!subject || subjectsOf(i).some((v) => v.trim() === subject)) &&
    (!language || languagesOf(i).includes(language)) &&
    (!tryFree || effectivePrice(i) === 0 || freeSampleOf(i) > 0)

  const total = all.length
  const visible = shelves
    .map((s) => ({ ...s, items: sortItems(s.items.filter(keep), sort) }))
    .filter((s) => s.items.length > 0)
  const shown = visible.reduce((n, s) => n + s.items.length, 0)
  const filtered = !!(q || exam || subject || language || tryFree)
  const single = shelves.length === 1
  const controls = sortable && total > 3

  const pages = pageCount(shown)
  const page = readPage(params.get("page"), shown)
  const start = (page - 1) * PAGE_SIZE
  // A page runs on from one shelf into the next.
  const onPage = visible
    .map((s, n) => {
      const before = visible
        .slice(0, n)
        .reduce((sum, v) => sum + v.items.length, 0)
      const from = Math.max(0, start - before)
      const to = Math.max(0, start + PAGE_SIZE - before)
      return { ...s, count: s.items.length, items: s.items.slice(from, to) }
    })
    .filter((s) => s.items.length > 0)

  function countLabel() {
    if (pages > 1) {
      const range = `${start + 1}–${Math.min(start + PAGE_SIZE, shown)}`
      return `Showing ${range} of ${shown} ${filtered ? "matches" : "products"}`
    }
    if (filtered) return `Showing ${shown} of ${total}`
    return `${total} ${total === 1 ? "product" : "products"}`
  }

  function reset() {
    toFirstPage()
    setQuery("")
    setExam(null)
    setSubject(null)
    setLanguage(null)
    setTryFree(false)
  }

  return (
    <div className="flex flex-col gap-4">
      {(controls || exams.length > 1 || subject || language) && (
        <div className="flex flex-col gap-3">
          {(controls || subjects.length > 1 || languages.length > 1) && (
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              {controls && (
                <div className="relative min-w-0 basis-full lg:flex-1 lg:basis-0">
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
                    onChange={(e) => {
                      toFirstPage()
                      setQuery(e.target.value)
                    }}
                    placeholder="Search by title, exam or subject"
                    className="h-11 w-full rounded-lg border border-input bg-background ps-9 pe-3 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"
                  />
                </div>
              )}
              {(subjects.length > 1 || subject) && (
                <Picker
                  label="Subject"
                  icon={BookOpen}
                  value={subject ?? ""}
                  onChange={(v) => {
                    toFirstPage()
                    setSubject(v || null)
                  }}
                  options={[
                    { value: "", label: "All subjects", count: total },
                    ...subjects.map(([name, count]) => ({
                      value: name,
                      label: name,
                      count,
                    })),
                  ]}
                  active={subject !== null}
                  className="max-sm:basis-2/5 sm:w-52"
                />
              )}
              {(languages.length > 1 || language) && (
                <Picker
                  label="Language"
                  icon={Languages}
                  value={language ?? ""}
                  onChange={(v) => {
                    toFirstPage()
                    setLanguage(v || null)
                  }}
                  options={[
                    { value: "", label: "All languages", count: total },
                    ...languages.map(([name, count]) => ({
                      value: name,
                      label: name,
                      count,
                    })),
                  ]}
                  active={language !== null}
                  className="sm:w-52"
                />
              )}
              {controls && (
                <Picker
                  label="Sort"
                  icon={ArrowUpDown}
                  value={sort}
                  onChange={(v) => {
                    toFirstPage()
                    setSort(v as Sort)
                  }}
                  options={Object.entries(SORTS).map(([value, label]) => ({
                    value,
                    label,
                  }))}
                  active={sort !== "recommended"}
                  className="sm:w-56"
                />
              )}
            </div>
          )}

          {(exams.length > 1 || canTryFree) && (
            <div
              role="group"
              aria-label="Filters"
              className={cn(
                "flex min-w-0 gap-2 max-sm:-my-1 max-sm:py-1 sm:flex-wrap",
                unfolded
                  ? "max-sm:max-h-80 max-sm:flex-wrap max-sm:overflow-y-auto"
                  : "[scrollbar-width:none] overflow-x-auto"
              )}
            >
              {exams.length > 1 && (
                <>
                  <Chip
                    label="All exams"
                    count={total}
                    active={exam === null}
                    onClick={() => pickExam(null)}
                  />
                  {examChips.map(([name, count]) => (
                    <Chip
                      key={name}
                      label={name}
                      count={count}
                      active={exam === name}
                      onClick={() => pickExam(exam === name ? null : name)}
                    />
                  ))}
                  {foldable && (
                    // On a phone it stays in reach at the foot of the scrolling list.
                    <div
                      className={cn(
                        "flex shrink-0",
                        unfolded &&
                          "max-sm:sticky max-sm:-bottom-2 max-sm:order-last max-sm:w-full max-sm:bg-background max-sm:py-2"
                      )}
                    >
                      <button
                        type="button"
                        aria-expanded={unfolded}
                        onClick={() => setAllExams(!allExams)}
                        className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-full border border-dashed border-input bg-background px-3.5 text-[0.9375rem] font-semibold text-primary transition-colors outline-none hover:border-solid hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/40 max-sm:grow"
                      >
                        {unfolded
                          ? "Show fewer"
                          : `${exams.length - examChips.length} more exams`}
                        <ChevronDown
                          className={cn(
                            "size-4 transition-transform",
                            unfolded && "rotate-180"
                          )}
                          aria-hidden
                        />
                      </button>
                    </div>
                  )}
                </>
              )}
              {exams.length > 1 && !foldable && canTryFree && (
                <span
                  aria-hidden
                  className="mx-1 h-6 w-px shrink-0 self-center bg-border"
                />
              )}
              {canTryFree && (
                <Chip
                  label="Free to try"
                  active={tryFree}
                  onClick={() => {
                    toFirstPage()
                    setTryFree(!tryFree)
                  }}
                />
              )}
            </div>
          )}
        </div>
      )}

      <div
        ref={results}
        tabIndex={-1}
        className="flex scroll-mt-36 flex-col gap-4 outline-none lg:scroll-mt-24"
      >
        {(controls || filtered) && (
          <div className="flex items-center gap-3 text-sm" aria-live="polite">
            <span className="font-medium">{countLabel()}</span>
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
            <p className="text-lg font-semibold">
              Nothing matches these filters
            </p>
            <p className="mt-1 text-muted-foreground">
              Try another search, or clear the filters to see everything.
            </p>
            <button
              type="button"
              onClick={reset}
              className={cn(
                buttonVariants({ size: "lg" }),
                "mt-5 h-11 px-5 text-base"
              )}
            >
              Clear filters
            </button>
          </div>
        ) : (
          onPage.map((s) => (
            <section
              key={s.kind}
              aria-labelledby={single ? undefined : `shelf-${s.kind}`}
              aria-label={single ? s.label : undefined}
              className={cn(
                "flex flex-col gap-4",
                !single && "not-first-of-type:mt-4"
              )}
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
                    {s.count}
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
        {pages > 1 && (
          <Pager page={page} pages={pages} hrefOf={hrefOf} onPage={goToPage} />
        )}
      </div>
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
      {items.map((item, n) => (
        <ProductCard key={item.id} item={item} kind={kind} n={n} />
      ))}
    </div>
  )
}

// A dropdown with a fixed width, so the row does not shift as the choice changes.
function Picker({
  label,
  icon: Icon,
  value,
  onChange,
  options,
  active,
  className,
}: {
  label: string
  icon: LucideIcon
  value: string
  onChange: (value: string) => void
  options: { value: string; label: string; count?: number }[]
  // Something other than the default is chosen.
  active: boolean
  className?: string
}) {
  return (
    <Select
      items={options}
      value={value}
      onValueChange={(v) => onChange(v ?? "")}
      modal={false}
    >
      <SelectTrigger
        aria-label={label}
        className={cn(
          "h-11! min-w-0 flex-1 gap-2 text-[0.9375rem] font-medium hover:bg-secondary data-placeholder:text-foreground data-popup-open:border-ring data-popup-open:ring-3 data-popup-open:ring-ring/30 max-sm:gap-1 max-sm:px-2.5 max-sm:text-sm sm:flex-none [&>svg:last-child]:transition-transform data-popup-open:[&>svg:last-child]:rotate-180",
          active &&
            "border-primary bg-accent text-accent-foreground hover:bg-accent",
          className
        )}
      >
        <Icon
          className={cn(
            "size-4 max-sm:hidden",
            !active && "text-muted-foreground"
          )}
          aria-hidden
        />
        <SelectValue className="block! min-w-0 truncate" />
      </SelectTrigger>
      <SelectContent
        alignItemWithTrigger={false}
        align="end"
        sideOffset={6}
        className="min-w-52 rounded-xl border p-1.5 ring-0"
      >
        {options.map((o) => (
          <SelectItem
            key={o.value}
            value={o.value}
            className="min-h-10 cursor-pointer rounded-lg text-[0.9375rem] data-highlighted:bg-secondary data-highlighted:text-foreground data-selected:bg-accent data-selected:text-accent-foreground"
          >
            {o.label}
            {o.count != null && (
              <span className="ms-auto ps-4 text-sm text-muted-foreground tabular-nums">
                {o.count}
              </span>
            )}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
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
