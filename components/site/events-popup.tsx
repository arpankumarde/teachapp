"use client"

import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Video,
  X,
} from "lucide-react"
import Link from "next/link"
import { useEffect, useState, type ReactNode } from "react"
import { EventRings } from "@/components/site/event-rings"
import { Button, buttonVariants } from "@/components/ui/button"
import type { EventInvite } from "@/lib/events"
import { rupees } from "@/lib/product"
import { cn } from "@/lib/utils"

const OPEN_AFTER_MS = 1200

// Closing the card lasts until the page is loaded again, also when the visitor moves to
// another page of the store and back.
let closed = false

// Half circles cut out of the sides where the two parts of the ticket meet.
const CUT_BELOW =
  "[mask-composite:intersect] [mask-image:radial-gradient(circle_at_0_100%,transparent_9px,black_9.5px),radial-gradient(circle_at_100%_100%,transparent_9px,black_9.5px)]"
const CUT_ABOVE =
  "[mask-composite:intersect] [mask-image:radial-gradient(circle_at_0_0,transparent_9px,black_9.5px),radial-gradient(circle_at_100%_0,transparent_9px,black_9.5px)]"

const TILE =
  "flex size-12 shrink-0 flex-col items-center justify-center rounded-xl bg-event-tint text-event"

function Ticket({
  event,
  children,
}: {
  event: EventInvite
  children?: ReactNode
}) {
  const Place = event.isOnline ? Video : MapPin
  return (
    <>
      <div
        className={cn(
          "relative overflow-hidden bg-linear-to-br from-event to-event-deep text-white",
          CUT_BELOW
        )}
      >
        {event.coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={event.coverUrl}
            alt=""
            className="aspect-[3/1] w-full object-cover max-sm:hidden"
          />
        ) : (
          <EventRings className="-end-16 -top-20 size-56 opacity-25" />
        )}
        <div className="relative flex flex-col gap-2.5 px-5 pt-4 pb-5">
          <p className="flex min-h-8 items-center gap-2 pe-10 text-[0.8125rem] font-medium text-event-muted">
            <span className="rounded-full bg-event-cta px-2.5 py-0.5 text-xs leading-normal font-bold text-event-cta-ink">
              {event.soon}
            </span>
            {event.fee > 0 ? `${rupees(event.fee)} ` : "Free "}
            {event.isOnline ? "online event" : "event"}
          </p>
          <h2 className="line-clamp-2 text-xl leading-[1.25] font-bold tracking-[-0.01em] text-balance wrap-anywhere">
            {event.title}
          </h2>
        </div>
      </div>
      <div className={cn("-mt-px bg-card", CUT_ABOVE)}>
        <div
          aria-hidden
          className="mx-4 border-t-2 border-dashed border-border"
        />
        <div className="flex flex-col gap-4 p-5">
          <ul className="flex flex-col gap-3 text-sm leading-snug">
            <li className="flex items-center gap-3">
              <span aria-hidden className={TILE}>
                <span className="font-heading text-lg leading-none font-extrabold tabular-nums">
                  {event.day}
                </span>
                <span className="mt-0.5 text-xs leading-none font-semibold">
                  {event.month}
                </span>
              </span>
              <time dateTime={event.startsAt} className="min-w-0">
                <span className="block font-semibold">{event.date}</span>
                <span className="block text-muted-foreground">
                  {event.time}
                </span>
              </time>
            </li>
            <li className="flex items-center gap-3">
              <span aria-hidden className={TILE}>
                <Place className="size-5" />
              </span>
              <span className="min-w-0">
                <span className="line-clamp-2 font-semibold wrap-anywhere">
                  {event.place}
                </span>
                {event.isOnline && (
                  <span className="block text-muted-foreground">
                    Join from anywhere
                  </span>
                )}
              </span>
            </li>
          </ul>
          <div className="flex flex-col gap-2.5">
            {/* The event's page signs the student in, checks the seats and takes the registration. */}
            <Link
              href={event.registerHref}
              className={cn(
                buttonVariants({ size: "lg" }),
                "h-12 w-full text-base font-bold"
              )}
            >
              {event.fee > 0
                ? `Register for ${rupees(event.fee)}`
                : "Register for free"}
              <span className="sr-only">: {event.title}</span>
              <ArrowRight aria-hidden />
            </Link>
            <p className="text-center text-[0.8125rem] text-muted-foreground">
              Registration closes {event.closes}
            </p>
          </div>
          {children}
        </div>
      </div>
    </>
  )
}

// A small card in the corner with the store's upcoming events, one at a time. It opens on
// every page load, and the page stays usable around it.
export function EventsPopup({ events }: { events: EventInvite[] }) {
  const [open, setOpen] = useState(false)
  const [index, setIndex] = useState(0)

  useEffect(() => {
    if (closed) return
    const timer = window.setTimeout(() => setOpen(true), OPEN_AFTER_MS)
    return () => window.clearTimeout(timer)
  }, [])

  if (!open || !events.length) return null
  const count = events.length
  const at = Math.min(index, count - 1)

  function close() {
    closed = true
    setOpen(false)
  }

  return (
    <section
      aria-label="Upcoming events"
      data-events-popup
      onKeyDown={(e) => {
        if (e.key === "Escape") close()
      }}
      className="fixed end-3 bottom-3 z-30 w-[calc(100vw-1.5rem)] max-w-84 drop-shadow-[0_18px_30px_rgb(20_14_40/0.2)] duration-300 outline-none motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-6 sm:end-6 sm:bottom-6"
    >
      <div className="relative max-h-[calc(100dvh-11rem)] [scrollbar-width:none] overflow-y-auto rounded-3xl">
        <button
          type="button"
          aria-label="Close upcoming events"
          onClick={close}
          className="absolute end-3 top-3 z-10 flex size-10 items-center justify-center rounded-full bg-event-deep/60 text-white transition-colors outline-none hover:bg-white hover:text-event focus-visible:ring-3 focus-visible:ring-event-muted"
        >
          <X className="size-5" aria-hidden />
        </button>
        <div aria-live="polite">
          <Ticket key={events[at].slug} event={events[at]}>
            {count > 1 && (
              <div className="-mb-2 flex items-center justify-between border-t pt-2">
                <Link
                  href="/events"
                  className="rounded-sm text-sm font-semibold text-primary outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/40"
                >
                  See all events
                </Link>
                <div className="-me-2 flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Previous event"
                    onClick={() => setIndex((at + count - 1) % count)}
                    className="rounded-full"
                  >
                    <ChevronLeft aria-hidden />
                  </Button>
                  <span className="text-sm text-muted-foreground tabular-nums">
                    {at + 1} of {count}
                  </span>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Next event"
                    onClick={() => setIndex((at + 1) % count)}
                    className="rounded-full"
                  >
                    <ChevronRight aria-hidden />
                  </Button>
                </div>
              </div>
            )}
          </Ticket>
        </div>
      </div>
    </section>
  )
}
