import { CalendarClock } from "lucide-react"
import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"
import { accessDate, hasEnded } from "@/lib/plans"

// When time-limited access ends, or that it has. Nothing for access with no end date.
export function AccessNote({
  expiresAt,
  storeHref,
}: {
  expiresAt: string | null | undefined
  // Where to buy another period; null when the item is not on sale here.
  storeHref: string | null
}) {
  if (!expiresAt) return null
  const buy = storeHref && `${storeHref}#buy`

  if (hasEnded(expiresAt))
    return (
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-lg bg-saving p-4 text-saving-foreground">
        <p className="me-auto min-w-0 text-sm sm:text-base">
          <span className="font-bold">
            Your access ended on {accessDate(expiresAt)}.
          </span>{" "}
          {buy
            ? "Renew it to carry on where you left off."
            : "This is not on sale right now, so it cannot be renewed."}
        </p>
        {buy && (
          <Link href={buy} className={buttonVariants({ size: "lg" })}>
            Renew access
          </Link>
        )}
      </div>
    )

  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
      <CalendarClock className="size-4 shrink-0" aria-hidden />
      <span>
        Access until{" "}
        <span className="font-semibold">{accessDate(expiresAt)}</span>
      </span>
      {buy && (
        <Link
          href={buy}
          className="rounded-sm font-semibold text-primary outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/40"
        >
          Extend access
        </Link>
      )}
    </p>
  )
}
