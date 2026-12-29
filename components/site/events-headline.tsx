"use client"

import { ArrowRight, CalendarDays, MapPin, Video } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import type { EventInvite } from "@/lib/events"
import { cn } from "@/lib/utils"
import { CONTAINER } from "./shell"

// The next event, on a strip that stays under the header of the store's pages. All of it opens
// the registration form. app/globals.css sets --headline to its height, which everything else
// that sticks to the top adds on.
export function EventsHeadline({ events }: { events: EventInvite[] }) {
  const pathname = usePathname()
  const next = events[0]
  // The event's own page already says all of this.
  if (!next || next.registerHref.split("#")[0] === pathname) return null
  const more = events.length - 1
  const Place = next.isOnline ? Video : MapPin
  return (
    <aside
      data-headline
      aria-label="Next event"
      className="group relative h-(--headline) bg-linear-to-r from-event-deep via-event to-event-deep text-white"
    >
      <div className={cn(CONTAINER, "flex h-full items-center gap-3 sm:gap-4")}>
        <span className="shrink-0 rounded-full bg-white/12 px-3 py-1 text-xs font-semibold text-event-cta ring-1 ring-white/15 ring-inset max-sm:hidden">
          {next.soon}
        </span>
        <div className="flex min-w-0 flex-1 flex-col sm:flex-row sm:items-center sm:gap-4">
          <p className="truncate font-heading text-sm leading-tight font-bold sm:text-[0.9375rem]">
            {next.title}
          </p>
          <p className="flex min-w-0 shrink-0 items-center gap-4 text-xs leading-tight text-event-muted max-sm:mt-0.5 sm:text-sm">
            <time
              dateTime={next.startsAt}
              className="flex items-center gap-1.5 whitespace-nowrap"
            >
              <CalendarDays className="size-4 max-sm:hidden" aria-hidden />
              {next.weekday}, {next.day} {next.month}, {next.start}
            </time>
            <span className="flex items-center gap-1.5 max-lg:hidden">
              <Place className="size-4" aria-hidden />
              {next.isOnline ? "Online" : "In person"}
            </span>
          </p>
        </div>
        {more > 0 && (
          <Link
            href="/events"
            className="relative z-10 shrink-0 rounded-sm text-sm font-medium text-event-muted underline-offset-4 outline-none hover:text-white hover:underline focus-visible:ring-3 focus-visible:ring-event-muted max-lg:hidden"
          >
            {more} more {more === 1 ? "event" : "events"}
          </Link>
        )}
        <Link
          href={next.registerHref}
          // Stretched over the strip, so a click anywhere on it registers.
          className="flex h-8 shrink-0 items-center gap-1.5 rounded-(--cta-radius) bg-event-cta px-3.5 text-sm font-bold text-event-cta-ink transition-colors outline-none group-hover:bg-white after:absolute after:inset-0 focus-visible:ring-3 focus-visible:ring-event-muted sm:px-4"
        >
          Register
          <ArrowRight
            className="size-4 transition-transform motion-safe:group-hover:translate-x-0.5"
            aria-hidden
          />
        </Link>
      </div>
    </aside>
  )
}
