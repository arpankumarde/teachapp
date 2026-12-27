import { MessageSquareReply, Star } from "lucide-react"
import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"
import type { Review } from "@/lib/reviews"
import { cn } from "@/lib/utils"

const FIRST_REVIEWS = 6

export function Stars({
  value,
  className,
}: {
  value: number
  className?: string
}) {
  const filled = Math.round(value)
  return (
    <span
      role="img"
      aria-label={`${value.toFixed(1)} out of 5`}
      className={cn("inline-flex items-center gap-0.5", className)}
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={cn(
            "size-4",
            n <= filled ? "fill-star text-star" : "fill-transparent text-input"
          )}
          aria-hidden
        />
      ))}
    </span>
  )
}

export function dated(iso: string | null) {
  if (!iso) return null
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return null
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  })
}

export function ReviewCard({
  review,
  storeName,
  showContext = true,
}: {
  review: Review
  storeName: string
  showContext?: boolean
}) {
  const date = dated(review.date)
  return (
    <article className="flex min-w-0 flex-col gap-2 rounded-xl border bg-card p-4 wrap-anywhere">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span
          aria-hidden
          className="flex size-8 items-center justify-center rounded-full bg-accent text-sm font-semibold text-accent-foreground"
        >
          {review.name.charAt(0)}
        </span>
        <span className="flex min-w-0 flex-col leading-tight">
          <span className="text-sm font-semibold">{review.name}</span>
          {date && (
            <time
              dateTime={review.date ?? undefined}
              className="text-xs text-muted-foreground"
            >
              {date}
            </time>
          )}
        </span>
        <Stars value={review.rating} className="ms-auto" />
      </div>
      {showContext && review.context && (
        <p className="text-xs text-muted-foreground">On {review.context}</p>
      )}
      {review.text && (
        <p className="text-[0.9375rem] leading-relaxed text-pretty whitespace-pre-line text-foreground">
          {review.text}
        </p>
      )}
      {review.reply && (
        <div className="mt-1 rounded-lg bg-tint px-3 py-2.5 text-sm">
          <p className="flex items-center gap-1.5 font-semibold text-primary">
            <MessageSquareReply className="size-4" aria-hidden />
            Reply from {storeName}
          </p>
          <p className="mt-1 leading-relaxed whitespace-pre-line text-foreground">
            {review.reply}
          </p>
        </div>
      )}
    </article>
  )
}

export function StarBars({
  reviews,
  onPaper = false,
}: {
  reviews: Review[]
  // Stronger bars, for a panel in the free products' paper colour.
  onPaper?: boolean
}) {
  const bars = [5, 4, 3, 2, 1].map((star) => ({
    star,
    n: reviews.filter((r) => r.rating === star).length,
  }))
  return (
    <ul className="flex flex-col gap-1.5" aria-label="Ratings by stars">
      {bars.map(({ star, n }) => (
        <li
          key={star}
          className="grid grid-cols-[2.25rem_minmax(0,1fr)_2rem] items-center gap-3 text-sm"
        >
          <span className="inline-flex items-center gap-1 font-medium tabular-nums">
            {star}
            <Star className="size-3.5 fill-star text-star" aria-hidden />
          </span>
          <span
            className={cn(
              "h-2 overflow-hidden rounded-full",
              onPaper ? "bg-card" : "bg-muted"
            )}
          >
            <span
              className={cn(
                "block h-full rounded-full",
                onPaper ? "bg-star" : "bg-primary"
              )}
              style={{ width: `${(n / reviews.length) * 100}%` }}
            />
          </span>
          <span
            className={cn(
              "text-end tabular-nums",
              !onPaper && "text-muted-foreground"
            )}
          >
            {n}
          </span>
        </li>
      ))}
    </ul>
  )
}

export function ReviewsSection({
  reviews,
  average,
  count,
  storeName,
  writeHref,
}: {
  reviews: Review[]
  average: number | null
  count: number
  storeName: string
  // Where a student who has this can review it.
  writeHref: string | null
}) {
  const total = count || reviews.length
  const mean =
    average ??
    (reviews.length
      ? reviews.reduce((n, r) => n + r.rating, 0) / reviews.length
      : null)
  const heading = (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 id="reviews" className="text-2xl font-bold tracking-[-0.01em]">
        Ratings and reviews
      </h2>
      {writeHref && (
        <Link
          href={writeHref}
          className={buttonVariants({ variant: "outline", size: "lg" })}
        >
          Write a review
        </Link>
      )}
    </div>
  )
  if (!total || mean === null)
    return writeHref ? (
      <section aria-labelledby="reviews">
        {heading}
        <p className="mt-3 text-base text-muted-foreground">
          No one has reviewed this yet. Yours would be the first.
        </p>
      </section>
    ) : null

  const written = reviews
    .filter((r) => r.text || r.reply)
    .sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""))
  const first = written.slice(0, FIRST_REVIEWS)
  const rest = written.slice(FIRST_REVIEWS)
  const card = (r: Review) => (
    <li key={r.id} className="min-w-0">
      <ReviewCard review={r} storeName={storeName} />
    </li>
  )

  return (
    <section
      aria-labelledby="reviews"
      className="scroll-mt-24"
      id="reviews-section"
    >
      {heading}
      <div className="mt-4 grid gap-6 rounded-2xl border bg-card p-5 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center sm:gap-10 sm:p-6">
        <div className="flex flex-col items-start gap-1.5">
          <p className="text-5xl font-bold tracking-tight tabular-nums">
            {mean.toFixed(1)}
          </p>
          <Stars value={mean} />
          <p className="text-sm text-muted-foreground">
            {total.toLocaleString("en-IN")} {total === 1 ? "rating" : "ratings"}
          </p>
        </div>
        {reviews.length > 0 && <StarBars reviews={reviews} />}
      </div>

      {written.length > 0 ? (
        <>
          <ul className="mt-4 grid gap-3 md:grid-cols-2">{first.map(card)}</ul>
          {rest.length > 0 && (
            <details className="group mt-3">
              <summary className="inline-flex cursor-pointer list-none rounded-sm text-sm font-semibold text-primary outline-none group-open:hidden hover:underline focus-visible:ring-3 focus-visible:ring-ring/40 [&::-webkit-details-marker]:hidden">
                Show all {written.length} reviews
              </summary>
              <ul className="grid gap-3 md:grid-cols-2">{rest.map(card)}</ul>
            </details>
          )}
        </>
      ) : (
        <p className="mt-3 text-sm text-muted-foreground">
          Students have rated this but no one has written a review yet.
        </p>
      )}
    </section>
  )
}
