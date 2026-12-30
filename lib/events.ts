import { cache } from "react"
import { db, hasDatabase } from "./db"
import { cacheDel, cacheGet, cacheSet } from "./redis"
import { textStart } from "./rich-text"

// The events a teacher holds for the students of this website. They are managed on Testkart but
// shown only here, and students register through Testkart (app/events/actions.ts). The database
// role cannot read join_url or who registered, so neither can end up on a page by mistake.

export type EventPayment = { formId: string; amount: number }

export type EventSummary = {
  slug: string
  title: string
  // The start of the description.
  excerpt: string
  coverUrl: string | null
  startsAt: string
  // Null when the teacher set no end time.
  endsAt: string | null
  // When the event is over: the end, or midnight in India on the day it starts.
  overAt: string
  // When registration stops: the time the teacher set, or the start.
  closesAt: string
  isOnline: boolean
  venue: string | null
  updatedAt: string
  // The form that takes the fee (lib/forms.ts), or null when registering is free.
  payment: EventPayment | null
}

export type StoreEvent = EventSummary & {
  id: string
  content: string
  // Null when there is no limit.
  seatsLeft: number | null
}

type Row = {
  id: string
  slug: string
  title: string
  content: string
  cover_url: string | null
  starts_at: Date
  ends_at: Date | null
  over_at: Date
  closes_at: Date
  is_online: boolean
  venue: string | null
  updated_at: Date
}

const TTL_SECONDS = 300
const EXCERPT_LENGTH = 160
// Enough of a description to make an excerpt from, markup included.
const EXCERPT_SOURCE = 2000

// over_at follows eventEndsAt in Testkart's helpers/storeEvents.
const COLUMNS = `id, slug, title, cover_url, starts_at, ends_at,
  coalesce(ends_at, (date_trunc('day', starts_at at time zone 'Asia/Kolkata') + interval '1 day')
    at time zone 'Asia/Kolkata') as over_at,
  coalesce(registration_closes_at, starts_at) as closes_at, is_online, venue, updated_at`

// The number changes with the shape of EventSummary, so a new release never reads old entries.
function key(storeId: number) {
  return `store:events:3:${storeId}`
}

export function eventPath(slug: string) {
  return `/events/${slug}`
}

// The registration form on an event's page.
export function registerPath(slug: string) {
  return `${eventPath(slug)}#register-heading`
}

// Without it an event would only look free: Testkart still refuses to register anyone unpaid.
async function paymentsOf(eventIds: string[]) {
  const payments = new Map<string, EventPayment>()
  if (!eventIds.length) return payments
  try {
    const { rows } = await db().query<{
      id: string
      event_id: string
      amount: string
    }>(
      `select id, event_id, amount from teach_forms
       where event_id = any($1) and published and amount > 0`,
      [eventIds]
    )
    for (const row of rows)
      payments.set(row.event_id, { formId: row.id, amount: Number(row.amount) })
  } catch (e) {
    console.error("[events] fees", e instanceof Error ? e.message : e)
  }
  return payments
}

function summary(row: Row, payment: EventPayment | null): EventSummary {
  return {
    slug: row.slug,
    title: row.title,
    excerpt: textStart(row.content, EXCERPT_LENGTH),
    coverUrl: row.cover_url,
    startsAt: row.starts_at.toISOString(),
    endsAt: row.ends_at?.toISOString() ?? null,
    overAt: row.over_at.toISOString(),
    closesAt: row.closes_at.toISOString(),
    isOnline: row.is_online,
    venue: row.venue,
    updatedAt: row.updated_at.toISOString(),
    payment,
  }
}

// Earliest first. Throws when the database cannot be read, so the events page answers with an
// error and not with an empty list.
export const loadEvents = cache(
  async (storeId: number): Promise<EventSummary[]> => {
    if (!storeId || !hasDatabase()) return []
    const cached = await cacheGet<EventSummary[]>(key(storeId))
    if (cached) return cached
    const { rows } = await db().query<Row>(
      `select ${COLUMNS}, left(content, ${EXCERPT_SOURCE}) as content
       from store_events
       where store_id = $1 and published
       order by starts_at, id`,
      [storeId]
    )
    const payments = await paymentsOf(rows.map((row) => row.id))
    const events = rows.map((row) => summary(row, payments.get(row.id) ?? null))
    await cacheSet(key(storeId), events, TTL_SECONDS)
    return events
  }
)

// For pages where events are an extra, such as the menu: none when they cannot be read.
export const getEvents = cache(
  async (storeId: number): Promise<EventSummary[]> => {
    try {
      return await loadEvents(storeId)
    } catch (e) {
      console.error("[events]", e instanceof Error ? e.message : e)
      return []
    }
  }
)

// Read from the database each time, because the seats left change with every registration.
export const getEvent = cache(
  async (storeId: number, slug: string): Promise<StoreEvent | null> => {
    if (!storeId || !hasDatabase()) return null
    const { rows } = await db().query<Row & { seats_left: number | null }>(
      `select content, ${COLUMNS},
         case when capacity is not null then
           greatest(0, capacity - (select count(*)::int from store_event_registrations r
             where r.event_id = store_events.id)) end as seats_left
       from store_events
       where store_id = $1 and slug = $2 and published`,
      [storeId, slug]
    )
    const row = rows[0]
    if (!row) return null
    const payments = await paymentsOf([row.id])
    return {
      ...summary(row, payments.get(row.id) ?? null),
      id: row.id,
      content: row.content,
      seatsLeft: row.seats_left,
    }
  }
)

export async function forgetEvents(storeId: number) {
  await cacheDel(key(storeId))
}

export function splitEvents(events: EventSummary[], now = new Date()) {
  const ended = (e: EventSummary) => new Date(e.overAt) <= now
  return {
    upcoming: events.filter((e) => !ended(e)),
    past: events.filter(ended).reverse(),
  }
}

// Why nobody can register any more, or null. Testkart checks the same in helpers/storeEvents.
export function closedReason(event: StoreEvent, now = new Date()) {
  if (new Date(event.overAt) <= now) return "This event has ended."
  if (new Date(event.closesAt) <= now) return "Registration has closed."
  if (event.seatsLeft === 0) return "All seats are taken."
  return null
}

const IN_INDIA = { timeZone: "Asia/Kolkata" } as const

export function eventDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "long",
    year: "numeric",
    ...IN_INDIA,
  })
}

export function eventTime(iso: string) {
  return new Date(iso).toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    ...IN_INDIA,
  })
}

// The day and hours of an event. One that runs past midnight names both days.
export function eventWhen({
  startsAt,
  endsAt,
}: Pick<EventSummary, "startsAt" | "endsAt">) {
  const [first, from] = [eventDate(startsAt), eventTime(startsAt)]
  if (!endsAt) return { date: first, time: `From ${from} IST` }
  const [last, to] = [eventDate(endsAt), eventTime(endsAt)]
  return first === last
    ? { date: first, time: `${from} to ${to} IST` }
    : { date: `${first}, ${from}`, time: `to ${last}, ${to} IST` }
}

export type EventInvite = {
  slug: string
  title: string
  registerHref: string
  coverUrl: string | null
  startsAt: string
  // The parts of the start, for the calendar leaf: "Sat", "3", "Jan".
  weekday: string
  day: string
  month: string
  // How far off it is: "Tomorrow", "In 5 days".
  soon: string
  // The time it starts, then the full day and hours.
  start: string
  date: string
  time: string
  place: string
  isOnline: boolean
  // Zero when registering is free.
  fee: number
  closes: string
}

// Counted in calendar days in India, so an event tomorrow morning is never "today".
export function howSoon(iso: string, now = new Date()) {
  const start = new Date(iso)
  if (start <= now) return "On now"
  const day = (d: Date) => Date.parse(d.toLocaleDateString("en-CA", IN_INDIA))
  const days = Math.round((day(start) - day(now)) / 86_400_000)
  if (days === 0) return "Today"
  return days === 1 ? "Tomorrow" : `In ${days} days`
}

// Upcoming events that still take registrations, with every date already written out, so
// client components need nothing else from this file (it reaches the database).
export function openInvites(
  events: EventSummary[],
  now = new Date()
): EventInvite[] {
  const part = (iso: string, options: Intl.DateTimeFormatOptions) =>
    new Date(iso).toLocaleDateString("en-IN", { ...options, ...IN_INDIA })
  return splitEvents(events, now)
    .upcoming.filter((e) => new Date(e.closesAt) > now)
    .map((e) => ({
      slug: e.slug,
      title: e.title,
      registerHref: registerPath(e.slug),
      coverUrl: e.coverUrl,
      startsAt: e.startsAt,
      weekday: part(e.startsAt, { weekday: "short" }),
      day: part(e.startsAt, { day: "numeric" }),
      month: part(e.startsAt, { month: "short" }),
      soon: howSoon(e.startsAt, now),
      start: eventTime(e.startsAt),
      ...eventWhen(e),
      place: e.isOnline ? "Online" : (e.venue ?? "Venue to be announced"),
      isOnline: e.isOnline,
      fee: e.payment?.amount ?? 0,
      closes: `${part(e.closesAt, { day: "numeric", month: "short" })}, ${eventTime(e.closesAt)}`,
    }))
}
