import { CalendarDays, MapPin, Video } from "lucide-react"
import Link from "next/link"
import { eventPath, eventWhen, type EventSummary } from "@/lib/events"

function EventCard({ event }: { event: EventSummary }) {
  const when = eventWhen(event)
  const Place = event.isOnline ? Video : MapPin
  return (
    <Link
      href={eventPath(event.slug)}
      className="group flex h-full flex-col overflow-hidden rounded-2xl bg-card shadow-card transition-shadow outline-none hover:shadow-card-hover focus-visible:ring-3 focus-visible:ring-ring"
    >
      {event.coverUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={event.coverUrl}
          alt=""
          loading="lazy"
          className="aspect-video w-full object-cover"
        />
      ) : (
        <span className="flex aspect-video w-full items-center justify-center bg-paper-live text-paper-live-ink">
          <CalendarDays className="size-10" aria-hidden />
        </span>
      )}
      <span className="flex flex-1 flex-col gap-2 p-4">
        <time dateTime={event.startsAt} className="text-[0.9375rem]">
          <span className="block font-semibold">{when.date}</span>
          <span className="block text-muted-foreground">{when.time}</span>
        </time>
        <h3 className="line-clamp-3 text-lg leading-tight font-semibold wrap-anywhere group-hover:text-primary group-hover:underline">
          {event.title}
        </h3>
        {event.excerpt && (
          <span className="line-clamp-2 text-[0.9375rem] leading-normal wrap-anywhere text-muted-foreground">
            {event.excerpt}
          </span>
        )}
        <span className="mt-auto flex items-start gap-2 pt-1 text-[0.9375rem] font-medium">
          <Place className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
          <span className="line-clamp-2 min-w-0 wrap-anywhere">
            {event.isOnline ? "Online" : event.venue}
          </span>
        </span>
      </span>
    </Link>
  )
}

export function EventGrid({ events }: { events: EventSummary[] }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
      {events.map((event) => (
        <li key={event.slug} className="min-w-0">
          <EventCard event={event} />
        </li>
      ))}
    </ul>
  )
}
