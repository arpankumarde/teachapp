import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Clock,
  MapPin,
  Users,
  Video,
} from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import type { ReactNode } from "react"
import { resultsHref } from "@/app/learn/_lib/attempt"
import { EventForm } from "@/components/site/event-form"
import { EventRings } from "@/components/site/event-rings"
import { JoinTest, StartTest } from "@/components/site/event-test"
import { JsonLd } from "@/components/site/json-ld"
import { PROSE } from "@/components/site/prose"
import { ShareButton } from "@/components/site/share-button"
import { CONTAINER } from "@/components/site/shell"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { buttonVariants } from "@/components/ui/button"
import { isPlaceholderName } from "@/lib/buyer-details"
import { signInPath } from "@/lib/checkout"
import {
  loadEventTest,
  loadRegistration,
  type EventTest,
  type Registration,
} from "@/lib/event-test"
import {
  closedReason,
  eventDate,
  eventPath,
  eventTime,
  eventWhen,
  getEvent,
  howSoon,
  type StoreEvent,
} from "@/lib/events"
import { formPath } from "@/lib/forms"
import { rupees } from "@/lib/product"
import { articleHtml } from "@/lib/rich-text"
import { getToken, getUser } from "@/lib/session"
import { requireStore } from "@/lib/store"
import { cn } from "@/lib/utils"

async function load(params: PageProps<"/events/[slug]">["params"]) {
  const store = await requireStore()
  const event = await getEvent(store.id, (await params).slug)
  if (!event) notFound()
  return { store, event }
}

export async function generateMetadata({
  params,
}: PageProps<"/events/[slug]">): Promise<Metadata> {
  const { store, event } = await load(params)
  const description = event.excerpt || undefined
  const image = event.coverUrl ?? store.avatarUrl
  return {
    title: event.title,
    description,
    alternates: { canonical: eventPath(event.slug) },
    openGraph: {
      type: "website",
      siteName: store.name,
      locale: "en_IN",
      url: eventPath(event.slug),
      title: event.title,
      description,
      images: image ? [{ url: image }] : undefined,
    },
    twitter: { card: event.coverUrl ? "summary_large_image" : "summary" },
  }
}

const HEADING = "text-xl font-bold tracking-[-0.01em] sm:text-2xl"
// The blocks under the dark band.
const PANEL = "flex flex-col gap-4 rounded-2xl border bg-card p-5 sm:p-7"

// When or where, on the dark band.
function Fact({
  icon: Icon,
  title,
  children,
}: {
  icon: typeof MapPin
  title: ReactNode
  children?: ReactNode
}) {
  return (
    <li className="flex min-w-0 items-center gap-3">
      <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-white/12 text-event-cta ring-1 ring-white/15 ring-inset">
        <Icon className="size-5" aria-hidden />
      </span>
      <span className="min-w-0 leading-snug wrap-anywhere">
        <span className="block font-semibold">{title}</span>
        {children && (
          <span className="block text-sm text-event-muted sm:text-[0.9375rem]">
            {children}
          </span>
        )}
      </span>
    </li>
  )
}

function stepsOf(event: StoreEvent, test: EventTest | "unavailable" | null) {
  const isTest = test !== null
  // A test opens at its own time, which need not be the event's.
  const startsAt =
    (test && test !== "unavailable" && test.startsAt) || event.startsAt
  const start = `${eventDate(startsAt)}, ${eventTime(startsAt)}`
  return [
    {
      title: "Register",
      text: event.payment
        ? "Sign in, enter your details and pay the fee."
        : "Sign in, then enter your name, email and mobile number.",
    },
    ...(event.isOnline
      ? [
          {
            title: "Come back here",
            text: isTest
              ? "Open this page before the start. The Start button is here."
              : "Open this page before the start. Your joining link, or the Start button for a live test, appears here.",
          },
          isTest
            ? { title: "Take the test", text: `It opens on ${start}.` }
            : { title: "Join online", text: `The event starts on ${start}.` },
        ]
      : [
          {
            title: "Plan your visit",
            text: event.venue
              ? `The venue is ${event.venue}.`
              : "The venue will be shown on this page.",
          },
          { title: "Attend", text: `The event starts on ${start}.` },
        ]),
  ]
}

function Moment({ iso }: { iso: string }) {
  return (
    <time dateTime={iso}>
      {eventDate(iso)}, {eventTime(iso)}
    </time>
  )
}

// The live test this event is about, for a student who registered.
function TestPanel({ event, test }: { event: StoreEvent; test: EventTest }) {
  const facts = [
    // Without a start time it opened as soon as it was published.
    ...(test.startsAt
      ? [{ label: "Test opens", value: <Moment iso={test.startsAt} /> }]
      : []),
    { label: "Test closes", value: <Moment iso={test.endsAt} /> },
    {
      label: "Paper",
      value: `${test.questions.toLocaleString("en-IN")} ${test.questions === 1 ? "question" : "questions"}, ${test.minutes.toLocaleString("en-IN")} minutes`,
    },
  ]
  const button = cn(buttonVariants({ size: "lg" }), "h-12 w-full text-base")
  return (
    <div className="flex flex-col gap-4">
      <dl className="flex flex-col gap-2.5 rounded-xl bg-event-tint p-4 text-[0.9375rem] leading-snug">
        {facts.map((fact) => (
          <div key={fact.label}>
            <dt className="text-muted-foreground">{fact.label}</dt>
            <dd className="font-semibold">{fact.value}</dd>
          </div>
        ))}
      </dl>
      {test.state === "join" ? (
        test.price > 0 ? (
          <Link href={test.payHref} prefetch={false} className={button}>
            Pay {rupees(test.price)} to join the test
          </Link>
        ) : (
          <JoinTest eventSlug={event.slug} />
        )
      ) : test.state === "closed" ? (
        <p>This test is not taking any more students.</p>
      ) : test.state === "ended" ? (
        <p>This test has ended.</p>
      ) : test.state === "done" ? (
        <Link href={resultsHref(test.itemId, test.slug)} className={button}>
          See my result
        </Link>
      ) : (
        <StartTest
          slug={test.slug}
          itemId={test.itemId}
          minutes={test.minutes}
          opensInMs={test.opensInMs}
          attempt={test.attempt}
        />
      )}
    </div>
  )
}

function Registered({
  event,
  mine,
  joinUrl,
  test,
}: {
  event: StoreEvent
  mine: NonNullable<Registration["registration"]>
  joinUrl: string | null
  test: EventTest | "unavailable" | null
}) {
  const ended = new Date(event.overAt) <= new Date()
  return (
    <div className="flex flex-col gap-4">
      <p
        role="status"
        className="flex items-center gap-2 rounded-xl bg-paper-notes px-4 py-3 font-semibold text-paper-notes-ink"
      >
        <CircleCheck className="size-5 shrink-0" aria-hidden />
        {ended ? "You registered for this event" : "You are registered"}
      </p>
      <p className="wrap-anywhere text-muted-foreground">
        {mine.name}
        <br />
        {mine.email}
        <br />
        {mine.phone}
      </p>
      {test && test !== "unavailable" ? (
        <TestPanel event={event} test={test} />
      ) : ended ? (
        <p>This event has ended.</p>
      ) : !event.isOnline ? (
        <p>See you at the venue.</p>
      ) : test ? (
        <p>The test is not open yet. Come back before the start.</p>
      ) : joinUrl ? (
        <a
          href={joinUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(
            buttonVariants({ size: "lg" }),
            "h-12 w-full text-base"
          )}
        >
          <Video aria-hidden />
          Join online
        </a>
      ) : (
        <p>The joining link will appear here. Come back before the start.</p>
      )}
    </div>
  )
}

export default async function EventPage({
  params,
}: PageProps<"/events/[slug]">) {
  const { store, event } = await load(params)
  const user = await getUser()
  const token = user ? await getToken() : null
  const { registration, joinUrl } = await loadRegistration(event.id, token)
  const test = token ? await loadEventTest(joinUrl, store, token) : null
  const closed = closedReason(event)
  const ended = new Date(event.overAt) <= new Date()
  const when = eventWhen(event)
  const url = `${store.origin}${eventPath(event.slug)}`

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Event",
          name: event.title,
          description: event.excerpt || undefined,
          image: event.coverUrl ?? undefined,
          startDate: event.startsAt,
          endDate: event.endsAt ?? undefined,
          eventStatus: "https://schema.org/EventScheduled",
          eventAttendanceMode: event.isOnline
            ? "https://schema.org/OnlineEventAttendanceMode"
            : "https://schema.org/OfflineEventAttendanceMode",
          location: event.isOnline
            ? { "@type": "VirtualLocation", url }
            : {
                "@type": "Place",
                name: event.venue ?? undefined,
                address: event.venue ?? undefined,
              },
          organizer: {
            "@type": "EducationalOrganization",
            name: store.name,
            url: store.origin,
          },
        }}
      />
      <div
        className={cn(
          CONTAINER,
          "grid gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1fr)_23rem] lg:grid-rows-[auto_1fr]"
        )}
      >
        <header className="relative full-bleed pt-4 pb-7 text-white [--band:var(--event)] sm:pt-7 sm:pb-12">
          <EventRings className="-end-64 -top-40 size-[34rem] opacity-15 max-lg:hidden" />
          <div className="relative flex flex-col gap-4 sm:gap-5">
            <Link
              href="/events"
              className="inline-flex w-fit items-center gap-1 rounded-sm text-sm font-medium text-event-muted outline-none hover:text-white hover:underline focus-visible:ring-3 focus-visible:ring-event-muted sm:text-base"
            >
              <ChevronLeft className="size-4" aria-hidden />
              All events
            </Link>
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm font-medium text-event-muted sm:mt-3 sm:text-base">
              <span className="rounded-full bg-event-cta px-3 py-0.5 text-sm font-bold text-event-cta-ink">
                {ended ? "Ended" : howSoon(event.startsAt)}
              </span>
              {event.payment ? `${rupees(event.payment.amount)} ` : "Free "}
              {event.isOnline ? "online event" : "event"}
            </p>
            <h1 className="text-[1.75rem] leading-[1.15] font-bold tracking-[-0.02em] text-balance wrap-anywhere sm:text-[clamp(2rem,3.8vw,2.75rem)] sm:leading-[1.1]">
              {event.title}
            </h1>
            <ul className="mt-1 grid gap-x-8 gap-y-4 border-t border-white/15 pt-5 sm:mt-2 sm:grid-cols-2 sm:pt-6">
              <Fact icon={CalendarDays} title={when.date}>
                {when.time}
              </Fact>
              <Fact
                icon={event.isOnline ? Video : MapPin}
                title={
                  event.isOnline
                    ? "Online"
                    : (event.venue ?? "Venue to be announced")
                }
              >
                {event.isOnline ? "Join from anywhere" : null}
              </Fact>
            </ul>
          </div>
        </header>

        <aside className="relative z-10 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:pt-7">
          <section
            aria-labelledby="register-heading"
            className="overflow-hidden rounded-2xl bg-card shadow-card lg:sticky lg:top-[calc(5rem+var(--headline))]"
          >
            {event.coverUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={event.coverUrl}
                alt=""
                className="aspect-video w-full border-b object-cover"
              />
            )}
            <div className="flex flex-col gap-5 p-5 sm:p-6">
              {/* Beside the title on a wide screen, so a link here need not scroll. */}
              <h2
                id="register-heading"
                className="scroll-mt-28 text-2xl leading-tight font-bold tracking-[-0.01em] lg:scroll-mt-[60rem]"
              >
                {registration
                  ? "Your registration"
                  : closed
                    ? "Registration"
                    : event.payment
                      ? `Register for ${rupees(event.payment.amount)}`
                      : "Register for free"}
              </h2>
              {registration ? (
                <Registered
                  event={event}
                  mine={registration}
                  joinUrl={joinUrl}
                  test={test}
                />
              ) : closed ? (
                <p className="rounded-xl bg-muted px-4 py-3 font-medium">
                  {closed}
                </p>
              ) : (
                <>
                  <ul className="flex flex-col gap-2.5 rounded-xl bg-event-tint p-4 text-[0.9375rem] leading-snug">
                    <li className="flex items-start gap-2.5">
                      <Clock
                        className="mt-0.5 size-4 shrink-0 text-event"
                        aria-hidden
                      />
                      <span>
                        <span className="block text-muted-foreground">
                          Registration closes
                        </span>
                        <time
                          dateTime={event.closesAt}
                          className="font-semibold"
                        >
                          {eventDate(event.closesAt)},{" "}
                          {eventTime(event.closesAt)}
                        </time>
                      </span>
                    </li>
                    {event.seatsLeft !== null && (
                      <li className="flex items-center gap-2.5 font-semibold">
                        <Users
                          className="size-4 shrink-0 text-event"
                          aria-hidden
                        />
                        {event.seatsLeft.toLocaleString("en-IN")}{" "}
                        {event.seatsLeft === 1 ? "seat" : "seats"} left
                      </li>
                    )}
                  </ul>
                  {event.payment ? (
                    <Link
                      href={formPath(event.payment.formId)}
                      prefetch={false}
                      className={cn(
                        buttonVariants({ size: "lg" }),
                        "h-12 w-full text-base font-bold"
                      )}
                    >
                      Register and pay
                    </Link>
                  ) : user ? (
                    <EventForm
                      slug={event.slug}
                      storeName={store.name}
                      known={{
                        name: isPlaceholderName(user.displayName)
                          ? ""
                          : (user.displayName ?? ""),
                        email: user.email ?? "",
                        phone: user.mobileNumber ?? "",
                      }}
                    />
                  ) : (
                    <div className="flex flex-col gap-3">
                      <Link
                        href={signInPath(eventPath(event.slug))}
                        className={cn(
                          buttonVariants({ size: "lg" }),
                          "h-12 w-full text-base font-bold"
                        )}
                      >
                        Sign in to register
                      </Link>
                      <p className="text-center text-sm text-muted-foreground">
                        You come back to this page after signing in.
                      </p>
                    </div>
                  )}
                </>
              )}
            </div>
            <div className="flex items-center justify-between gap-3 border-t px-5 py-4 sm:px-6">
              <p className="text-[0.9375rem] leading-snug text-muted-foreground">
                {closed ? "Share this event" : "Invite a friend"}
              </p>
              <ShareButton
                url={url}
                title={event.title}
                what="this event"
                storeName={store.name}
                className="shrink-0"
              />
            </div>
          </section>
        </aside>

        <div className="flex min-w-0 flex-col gap-5 lg:col-start-1 lg:pt-2">
          {event.content.trim() && (
            <section aria-labelledby="about-event" className={PANEL}>
              <h2 id="about-event" className={HEADING}>
                About this event
              </h2>
              <div
                className={PROSE}
                dangerouslySetInnerHTML={{ __html: articleHtml(event.content) }}
              />
            </section>
          )}
          {!ended && (!closed || registration) && (
            <section aria-labelledby="how-to-attend" className={PANEL}>
              <h2 id="how-to-attend" className={HEADING}>
                How to attend
              </h2>
              <ol className="flex flex-col">
                {stepsOf(event, test).map((step, n) => (
                  // The line joins each number to the next one.
                  <li
                    key={step.title}
                    className="relative flex gap-4 pb-6 not-last:before:absolute not-last:before:start-4.25 not-last:before:top-10 not-last:before:bottom-1 not-last:before:w-0.5 not-last:before:bg-event-tint last:pb-0"
                  >
                    <span
                      aria-hidden
                      className="flex size-9 shrink-0 items-center justify-center rounded-full bg-event font-heading text-base font-bold text-white tabular-nums"
                    >
                      {n + 1}
                    </span>
                    <div className="min-w-0 pt-1.5">
                      <h3 className="leading-snug font-bold">{step.title}</h3>
                      <p className="mt-1 text-[0.9375rem] leading-normal wrap-anywhere text-muted-foreground">
                        {step.text}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          )}
          <section aria-labelledby="hosted-by" className={PANEL}>
            <h2 id="hosted-by" className={HEADING}>
              Hosted by
            </h2>
            <Link
              href="/about"
              className="group -m-2 flex items-center gap-4 rounded-xl p-2 transition-colors outline-none hover:bg-event-tint focus-visible:ring-3 focus-visible:ring-ring/40"
            >
              <Avatar className="size-14 shrink-0">
                {store.avatarUrl && (
                  <AvatarImage src={store.avatarUrl} alt="" />
                )}
                <AvatarFallback className="bg-event text-lg font-bold text-white">
                  {store.name.slice(0, 1)}
                </AvatarFallback>
              </Avatar>
              <span className="min-w-0 flex-1">
                <span className="block text-lg leading-tight font-bold wrap-anywhere">
                  {store.name}
                </span>
                {store.tagline && (
                  <span className="mt-1 line-clamp-2 text-[0.9375rem] leading-normal text-muted-foreground">
                    {store.tagline}
                  </span>
                )}
              </span>
              <ChevronRight
                className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:text-event motion-safe:group-hover:translate-x-0.5"
                aria-hidden
              />
            </Link>
          </section>
        </div>
      </div>
    </>
  )
}
