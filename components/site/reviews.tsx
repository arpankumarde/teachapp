import { MessageSquareReply, Star } from "lucide-react"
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
            n <= filled
              ? "fill-amber-500 text-amber-600"
              : "fill-transparent text-foreground/25"
          )}
          aria-hidden
        />
      ))}
    </span>
  )
}

function dated(iso: string | null) {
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
          className="flex size-8 items-center justify-center rounded-full bg-tint text-sm font-semibold text-primary"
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
        <p className="text-[0.9375rem] leading-relaxed text-pretty whitespace-pre-line text-foreground/90">
          {review.text}
        </p>
      )}
      {review.reply && (
        <div className="mt-1 rounded-lg bg-tint px-3 py-2.5 text-sm">
          <p className="flex items-center gap-1.5 font-semibold text-primary">
            <MessageSquareReply className="size-4" aria-hidden />
            Reply from {storeName}
          </p>
          <p className="mt-1 leading-relaxed whitespace-pre-line text-foreground/85">
            {review.reply}
          </p>
        </div>
      )}
    </article>
  )
}

export function ReviewsSection({
  reviews,
  average,
  count,
  storeName,
}: {
  reviews: Review[]
  average: number | null
  count: number
  storeName: string
}) {
  const total = count || reviews.length
  const mean =
    average ??
    (reviews.length
      ? reviews.reduce((n, r) => n + r.rating, 0) / reviews.length
      : null)
  if (!total || mean === null) return null

  const bars = [5, 4, 3, 2, 1].map((star) => ({
    star,
    n: reviews.filter((r) => r.rating === star).length,
  }))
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
      <h2 id="reviews" className="text-xl font-bold tracking-tight">
        Ratings and reviews
      </h2>
      <div className="mt-4 grid gap-6 rounded-2xl border bg-card p-5 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center sm:gap-10 sm:p-6">
        <div className="flex flex-col items-start gap-1.5">
          <p className="text-4xl font-bold tracking-tight tabular-nums">
            {mean.toFixed(1)}
          </p>
          <Stars value={mean} />
          <p className="text-sm text-muted-foreground">
            {total.toLocaleString("en-IN")} {total === 1 ? "rating" : "ratings"}
          </p>
        </div>
        {reviews.length > 0 && (
          <ul className="flex flex-col gap-1.5" aria-label="Ratings by stars">
            {bars.map(({ star, n }) => (
              <li
                key={star}
                className="grid grid-cols-[2.25rem_minmax(0,1fr)_2rem] items-center gap-3 text-sm"
              >
                <span className="inline-flex items-center gap-1 font-medium tabular-nums">
                  {star}
                  <Star
                    className="size-3.5 fill-amber-500 text-amber-600"
                    aria-hidden
                  />
                </span>
                <span className="h-2 overflow-hidden rounded-full bg-muted">
                  <span
                    className="block h-full rounded-full bg-primary"
                    style={{ width: `${(n / reviews.length) * 100}%` }}
                  />
                </span>
                <span className="text-end text-muted-foreground tabular-nums">
                  {n}
                </span>
              </li>
            ))}
          </ul>
        )}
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
