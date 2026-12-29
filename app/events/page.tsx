import type { Metadata } from "next"
import { EventGrid } from "@/components/site/events"
import { PageHeader } from "@/components/site/page-header"
import { CONTAINER } from "@/components/site/shell"
import { loadEvents, splitEvents } from "@/lib/events"
import { requireStore } from "@/lib/store"
import { cn } from "@/lib/utils"

const PAST_EVENTS = 12

const HEADING = "text-2xl font-bold tracking-[-0.01em] sm:text-[1.75rem]"

export async function generateMetadata(): Promise<Metadata> {
  const store = await requireStore()
  return {
    title: "Events",
    description: `Seminars, workshops and live sessions from ${store.name}.`,
    alternates: { canonical: "/events" },
  }
}

export default async function EventsPage() {
  const store = await requireStore()
  const { upcoming, past } = splitEvents(await loadEvents(store.id))

  return (
    <>
      <PageHeader
        title="Events"
        tone="live"
        lede={`Seminars, workshops and live sessions from ${store.name}.`}
      />
      <div className={cn(CONTAINER, "flex flex-col gap-12 pt-8")}>
        <section
          aria-labelledby="upcoming-events"
          className="flex flex-col gap-5"
        >
          <h2 id="upcoming-events" className={HEADING}>
            Upcoming
          </h2>
          {upcoming.length > 0 ? (
            <EventGrid events={upcoming} />
          ) : (
            <p className="text-lg text-muted-foreground">
              No events are planned right now. Please check back later.
            </p>
          )}
        </section>
        {past.length > 0 && (
          <section
            aria-labelledby="past-events"
            className="flex flex-col gap-5"
          >
            <h2 id="past-events" className={HEADING}>
              Past events
            </h2>
            <EventGrid events={past.slice(0, PAST_EVENTS)} />
          </section>
        )}
      </div>
    </>
  )
}
