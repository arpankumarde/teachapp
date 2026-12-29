import "server-only"
import { api, ApiError } from "./api"
import { getCaller } from "./caller"
import { checkoutPath } from "./checkout"
import { ROOT_DOMAIN } from "./hosts"
import type { StoreContext } from "./store"

// A teacher makes an event out of a live test by giving the test's page as the event's joining
// link. Registering for the event then also puts the student in the test, and the event's page
// starts it. Testkart alone decides who may join and when the paper opens
// (helpers/liveTestAttemptWindow), so nothing here has to be trusted.

// Testkart's endpoints/store/event/registration_GET.schema.ts and register_POST.schema.ts describe
// this answer; change both sides together.
export type Registration = {
  registration: { name: string; email: string; phone: string } | null
  joinUrl: string | null
}

// Links are real addresses even where the site itself runs on another domain, as in development.
const WEBSITE_DOMAINS = ["teachapp.in", ROOT_DOMAIN]

const NOT_REGISTERED: Registration = { registration: null, joinUrl: null }

// The parts of Testkart's live-tests/details a store needs.
type Details = {
  id: number
  slug: string
  teacherId: number
  price: number
  discountPrice: number | null
  startTime: string | null
  endTime: string
  isEnrolled: boolean
  canEnroll: boolean
  // True from the moment a paper is opened, not only once it is handed in.
  hasAttempted: boolean
  mockTestDetails: {
    firstTestItemId: number
    totalQuestions: number
    durationMinutes: number
  }
}

export type EventTest = {
  id: number
  slug: string
  itemId: number
  startsAt: string | null
  endsAt: string
  questions: number
  minutes: number
  // Zero when anyone can join.
  price: number
  payHref: string
  // Until the paper opens, by this server's clock.
  opensInMs: number
  // An open paper the student can go back to.
  attempt: { attemptId: number; startedAt: string | null } | null
  state: "join" | "closed" | "upcoming" | "open" | "continue" | "done" | "ended"
}

// When it cannot be read the student sees the form, and registering again changes nothing.
export async function loadRegistration(
  eventId: number,
  token: string | null
): Promise<Registration> {
  const caller = await getCaller()
  if (!token || !caller) return NOT_REGISTERED
  try {
    return await api<Registration>(
      `store/event/registration?eventId=${eventId}`,
      { token, caller, timeoutMs: 10_000 }
    )
  } catch (e) {
    console.error("[events]", e instanceof Error ? e.message : e)
    return NOT_REGISTERED
  }
}

// The live test a joining link leads to: /live/<slug> on this website, or the same test's page on
// Testkart. Null for every other link.
export function liveTestSlug(joinUrl: string | null, origin: string) {
  if (!joinUrl) return null
  let url: URL
  try {
    url = new URL(joinUrl)
  } catch {
    return null
  }
  const host = url.hostname.replace(/^www\./, "")
  const pattern =
    host === "testkart.in"
      ? /^\/live-test\/([^/]+)\/?$/
      : host === new URL(origin).hostname.replace(/^www\./, "") ||
          WEBSITE_DOMAINS.some((domain) => host.endsWith(`.${domain}`))
        ? /^\/(?:learn\/)?live\/([^/]+)\/?$/
        : null
  const slug = pattern?.exec(url.pathname)?.[1]
  if (!slug) return null
  try {
    return decodeURIComponent(slug)
  } catch {
    return null
  }
}

function stateOf(
  details: Details,
  attempt: EventTest["attempt"],
  now: number
): EventTest["state"] {
  if (attempt) return "continue"
  if (details.hasAttempted) return "done"
  if (now > Date.parse(details.endTime)) return "ended"
  if (!details.isEnrolled) return details.canEnroll ? "join" : "closed"
  return details.startTime && now < Date.parse(details.startTime)
    ? "upcoming"
    : "open"
}

// Null when the link is not one of this teacher's live tests, so it stays an ordinary link.
// "unavailable" when it is a live test that cannot be shown now, such as an unpublished one.
export async function loadEventTest(
  joinUrl: string | null,
  store: StoreContext,
  token: string
): Promise<EventTest | "unavailable" | null> {
  const slug = liveTestSlug(joinUrl, store.origin)
  if (!slug) return null
  try {
    const details = await api<Details>(
      `live-tests/details?slug=${encodeURIComponent(slug)}`,
      { token, timeoutMs: 10_000 }
    )
    if (details.teacherId !== store.teacherId) return null
    const paper = details.mockTestDetails
    const { attempt } = details.isEnrolled
      ? await api<{ attempt: EventTest["attempt"] }>(
          `student/test-item/saved-attempt?testItemId=${paper.firstTestItemId}`,
          { token, timeoutMs: 10_000 }
        )
      : { attempt: null }
    const now = Date.now()
    return {
      id: details.id,
      slug: details.slug,
      itemId: paper.firstTestItemId,
      startsAt: details.startTime,
      endsAt: details.endTime,
      questions: paper.totalQuestions,
      minutes: paper.durationMinutes,
      price: details.discountPrice ?? details.price,
      payHref: checkoutPath({ kind: "live", slug: details.slug }),
      opensInMs: details.startTime
        ? Math.max(0, Date.parse(details.startTime) - now)
        : 0,
      attempt: attempt && {
        attemptId: attempt.attemptId,
        startedAt: attempt.startedAt,
      },
      state: stateOf(details, attempt, now),
    }
  } catch (e) {
    console.error("[events]", slug, e instanceof Error ? e.message : e)
    return "unavailable"
  }
}

// Puts a registered student in the event's free live test. A paid one is left for them to pay for.
export async function joinEventTest(
  joinUrl: string | null,
  store: StoreContext,
  token: string
) {
  const test = await loadEventTest(joinUrl, store, token)
  if (!test) return
  if (test === "unavailable")
    throw new ApiError("This test is not available right now.", 503)
  if (test.state !== "join" || test.price > 0) return
  await api("live-tests/enroll", {
    method: "POST",
    body: { liveTestId: test.id },
    token,
    caller: await getCaller(),
    timeoutMs: 15_000,
  })
}
