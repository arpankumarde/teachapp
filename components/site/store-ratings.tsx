import Link from "next/link"
import { dated, StarBars, Stars } from "@/components/site/reviews"
import type { StoreReview } from "@/lib/reviews"
import { cn } from "@/lib/utils"

// A lone short review is set large, so it holds the space beside the score.
const SHORT_QUOTE = 140

function Quote({ review, large }: { review: StoreReview; large: boolean }) {
  const date = dated(review.date)
  return (
    <Link
      href={`/test/${encodeURIComponent(review.item.slug)}#reviews-section`}
      className="group flex h-full flex-col justify-between gap-5 p-6 outline-none focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:ring-inset sm:px-8"
    >
      <span className="flex flex-col gap-3">
        <Stars value={review.rating} />
        <span
          className={cn(
            "text-pretty wrap-anywhere",
            large
              ? "font-heading text-2xl leading-snug font-bold tracking-[-0.015em]"
              : "line-clamp-4 text-lg leading-relaxed"
          )}
        >
          {review.text}
        </span>
      </span>
      <span className="flex items-center gap-3">
        <span
          aria-hidden
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent font-semibold text-accent-foreground"
        >
          {review.name.charAt(0)}
        </span>
        <span className="min-w-0 text-[0.9375rem] leading-snug">
          <span className="font-semibold">{review.name}</span>
          {date && (
            <time
              dateTime={review.date ?? undefined}
              className="ms-2 text-sm text-muted-foreground"
            >
              {date}
            </time>
          )}
          <span className="line-clamp-2 text-sm text-muted-foreground group-hover:underline">
            {review.item.title}
          </span>
        </span>
      </span>
    </Link>
  )
}

// The store's average and star breakdown, with written reviews beside them.
export function StoreRatings({
  average,
  count,
  reviews,
  testsOnly,
  quotes,
}: {
  average: number
  count: number
  // Shown as a star breakdown; empty leaves the breakdown out.
  reviews: StoreReview[]
  // Other products have ratings too, which the breakdown cannot include.
  testsOnly: boolean
  quotes: StoreReview[]
}) {
  return (
    <section aria-labelledby="ratings" className="flex flex-col gap-5">
      <h2
        id="ratings"
        className="text-[clamp(1.5rem,3vw,2rem)] leading-tight font-bold tracking-[-0.02em]"
      >
        What students say
      </h2>
      <div
        className={cn(
          "grid gap-3 sm:gap-4",
          // A lone review needs less room than the score; more need the most.
          quotes.length === 1 &&
            "lg:grid-cols-[minmax(0,1.42fr)_minmax(0,1fr)]",
          quotes.length > 1 && "lg:grid-cols-[minmax(0,1fr)_minmax(0,1.42fr)]"
        )}
      >
        <div className="@container rounded-[1.75rem] bg-paper-free text-paper-free-ink">
          <div className="grid h-full content-center gap-6 p-6 sm:p-8 @[36rem]:grid-cols-[auto_minmax(0,1fr)] @[36rem]:items-center @[36rem]:gap-12">
            <div className="flex items-center gap-4">
              <p className="font-heading text-7xl leading-none font-bold tracking-[-0.04em] tabular-nums">
                {average.toFixed(1)}
              </p>
              <div className="flex flex-col gap-1.5">
                <Stars value={average} className="[&_svg]:size-5" />
                <p className="leading-snug font-medium">
                  {count.toLocaleString("en-IN")} student ratings
                </p>
              </div>
            </div>
            {reviews.length > 0 && (
              <div className="flex flex-col gap-3">
                <StarBars reviews={reviews} onPaper />
                {testsOnly && (
                  <p className="text-sm">
                    Breakdown of {reviews.length.toLocaleString("en-IN")} test
                    series ratings
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
        {quotes.length > 0 && (
          <ul className="flex flex-col divide-y overflow-hidden rounded-[1.75rem] border bg-card">
            {quotes.map((q) => (
              <li key={`${q.item.id}-${q.id}`} className="min-w-0 flex-1">
                <Quote
                  review={q}
                  large={
                    quotes.length === 1 && (q.text?.length ?? 0) <= SHORT_QUOTE
                  }
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
