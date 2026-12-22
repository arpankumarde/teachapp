import Link from "next/link"
import { ReviewCard, StarBars, Stars } from "@/components/site/reviews"
import { TONES } from "@/components/site/tone"
import type { StoreReview } from "@/lib/reviews"
import { cn } from "@/lib/utils"

const TILE = "flex min-w-0 flex-col rounded-2xl p-5 sm:p-6"

// Spans keep every row full whether the store has one, two or three quotes.
const QUOTE_SPANS: Record<number, string[]> = {
  1: ["col-span-2 lg:col-span-6"],
  2: [
    "col-span-2 sm:col-span-1 lg:col-span-3",
    "col-span-2 sm:col-span-1 lg:col-span-3",
  ],
  3: [
    "col-span-2 lg:col-span-2",
    "col-span-2 sm:col-span-1 lg:col-span-2",
    "col-span-2 sm:col-span-1 lg:col-span-2",
  ],
}

function StatTile({
  value,
  label,
  className,
}: {
  value: number
  label: string
  className?: string
}) {
  return (
    <li className={cn(TILE, "justify-center gap-1", className)}>
      <p className="text-3xl leading-tight font-bold tracking-tight tabular-nums sm:text-4xl">
        {value.toLocaleString("en-IN")}
      </p>
      <p className="text-base leading-snug">{label}</p>
    </li>
  )
}

export function RatingBento({
  average,
  count,
  reviews,
  testsOnly,
  quotes,
  stats,
  storeName,
}: {
  average: number
  count: number
  // Shown as a star breakdown; empty leaves the breakdown out.
  reviews: StoreReview[]
  // Other products have ratings too, which the breakdown cannot include.
  testsOnly: boolean
  quotes: StoreReview[]
  stats: { value: number; label: string }[]
  storeName: string
}) {
  const spans = QUOTE_SPANS[quotes.length] ?? []
  const lead = cn(
    reviews.length ? "sm:col-span-1" : "sm:col-span-2",
    stats.length
      ? reviews.length
        ? "lg:col-span-2"
        : "lg:col-span-4"
      : reviews.length
        ? "lg:col-span-3"
        : "lg:col-span-6"
  )
  return (
    <section aria-labelledby="ratings">
      <h2 id="ratings" className="text-2xl font-bold tracking-[-0.01em]">
        Ratings and reviews
      </h2>
      <ul className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-6">
        <li
          className={cn(
            TILE,
            "col-span-2 justify-center gap-2 lg:row-span-2",
            lead,
            TONES.free.paper,
            TONES.free.ink
          )}
        >
          <p className="text-7xl leading-none font-bold tracking-tight tabular-nums">
            {average.toFixed(1)}
          </p>
          <Stars value={average} className="[&_svg]:size-6" />
          <p className="text-base font-medium">
            Average of {count.toLocaleString("en-IN")} student ratings
          </p>
        </li>
        {reviews.length > 0 && (
          <li
            className={cn(
              TILE,
              "col-span-2 justify-center gap-3 border bg-card lg:row-span-2",
              lead
            )}
          >
            <StarBars reviews={reviews} />
            {testsOnly && (
              <p className="text-sm text-muted-foreground">
                From {reviews.length.toLocaleString("en-IN")} test series
                ratings
              </p>
            )}
          </li>
        )}
        {stats.map((s, i) => (
          <StatTile
            key={s.label}
            {...s}
            className={cn(
              i === 0
                ? [TONES.course.paper, TONES.course.ink]
                : [TONES.notes.paper, TONES.notes.ink],
              "lg:col-span-2",
              stats.length === 1 && "col-span-2 lg:row-span-2"
            )}
          />
        ))}
        {quotes.map((q, i) => (
          <li key={`${q.item.id}-${q.id}`} className={cn("min-w-0", spans[i])}>
            <Link
              href={`/test/${encodeURIComponent(q.item.slug)}#reviews-section`}
              className="block h-full rounded-2xl outline-none focus-visible:ring-3 focus-visible:ring-ring/40 [&>article]:h-full [&>article]:rounded-2xl hover:[&>article]:border-primary [&>article]:sm:p-6"
            >
              <ReviewCard
                review={{ ...q, context: q.item.title }}
                storeName={storeName}
              />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
