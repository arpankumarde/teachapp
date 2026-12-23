import type { Tracking } from "./tracking"

// Browser side of lib/tracking.ts: loads each service's own script and reports page
// views and sales to it. Every service has a queue, so calls made before its script
// arrives are kept.

export type Purchase = {
  orderId: number
  value: number
  items: { id: string; name: string; price: number }[]
}

type Queue = ((...args: unknown[]) => void) & Record<string, unknown>

type TrackerWindow = Window & {
  dataLayer?: unknown[]
  gtag?: Queue
  clarity?: Queue
  hj?: Queue
  _hjSettings?: { hjid: number; hjsv: number }
  _uxa?: unknown[]
  fbq?: Queue
  _fbq?: Queue
  snaptr?: Queue
  lintrk?: Queue
  _linkedin_partner_id?: string
  _linkedin_data_partner_ids?: string[]
}

const CURRENCY = "INR"

let started = false
let lastPath = ""

function load(src: string) {
  const script = document.createElement("script")
  script.async = true
  script.src = src
  document.head.appendChild(script)
}

// A tracker that throws must not take the store down with it.
function each(steps: (() => void)[]) {
  for (const step of steps) {
    try {
      step()
    } catch (e) {
      console.warn("[tracking]", e)
    }
  }
}

function queued(): Queue {
  const queue: unknown[] = []
  const call = (...args: unknown[]) => void queue.push(args)
  return Object.assign(call, { q: queue }) as unknown as Queue
}

function isContentsquare(id: string) {
  return id.length >= 10
}

function startGoogle(w: TrackerWindow, ids: string[]) {
  const layer = (w.dataLayer ??= [])
  // Google's script only reads entries that are an arguments object.
  w.gtag = function () {
    // eslint-disable-next-line prefer-rest-params
    layer.push(arguments)
  } as unknown as Queue
  w.gtag("js", new Date())
  // By default the cookies are set on teachapp.in, which every store shares.
  for (const id of ids)
    w.gtag("config", id, { cookie_domain: w.location.hostname })
  load(`https://www.googletagmanager.com/gtag/js?id=${ids[0]}`)
}

function startClarity(w: TrackerWindow, id: string) {
  w.clarity = queued()
  load(`https://www.clarity.ms/tag/${id}`)
}

function startHotjar(w: TrackerWindow, id: string) {
  if (isContentsquare(id)) {
    w._uxa ??= []
    load(`https://t.contentsquare.net/uxa/${id}.js`)
    return
  }
  w.hj = queued()
  w._hjSettings = { hjid: Number(id), hjsv: 6 }
  load(`https://static.hotjar.com/c/hotjar-${id}.js?sv=6`)
}

function startMeta(w: TrackerWindow, id: string) {
  const queue: unknown[] = []
  const fbq = ((...args: unknown[]) => {
    const call = fbq.callMethod as ((...a: unknown[]) => void) | undefined
    if (call) call.apply(fbq, args)
    else queue.push(args)
  }) as Queue
  Object.assign(fbq, { push: fbq, loaded: true, version: "2.0", queue })
  w.fbq = fbq
  w._fbq = fbq
  load("https://connect.facebook.net/en_US/fbevents.js")
  fbq("init", id)
  fbq("track", "PageView")
}

function startSnapchat(w: TrackerWindow, id: string) {
  const queue: unknown[] = []
  const snaptr = ((...args: unknown[]) => {
    const handle = snaptr.handleRequest as
      ((...a: unknown[]) => void) | undefined
    if (handle) handle.apply(snaptr, args)
    else queue.push(args)
  }) as Queue
  snaptr.queue = queue
  w.snaptr = snaptr
  load("https://sc-static.net/scevent.min.js")
  snaptr("init", id)
  snaptr("track", "PAGE_VIEW")
}

function startLinkedIn(w: TrackerWindow, id: string) {
  w._linkedin_partner_id = id
  ;(w._linkedin_data_partner_ids ??= []).push(id)
  w.lintrk = queued()
  load("https://snap.licdn.com/li.lms-analytics/insight.min.js")
}

// Safe to call again: only the first call loads anything.
export function startTrackers(t: Tracking) {
  if (started) return
  started = true
  lastPath = window.location.pathname
  const w = window as TrackerWindow
  const google = [t.googleAnalytics, t.googleAds].filter(
    (id): id is string => !!id
  )
  each([
    () => google.length && startGoogle(w, google),
    () => t.clarity && startClarity(w, t.clarity),
    () => t.hotjar && startHotjar(w, t.hotjar),
    () => t.metaPixel && startMeta(w, t.metaPixel),
    () => t.snapchat && startSnapchat(w, t.snapchat),
    () => t.linkedIn && startLinkedIn(w, t.linkedIn),
  ])
}

// Moving between pages does not reload the site. Google Ads and Snapchat have to be told;
// the others notice the new address themselves. Meta drops a repeated PageView sent by hand.
export function trackPageView(t: Tracking) {
  const path = window.location.pathname
  if (!started || path === lastPath) return
  lastPath = path
  const w = window as TrackerWindow
  each([
    () =>
      t.googleAds &&
      w.gtag?.("event", "page_view", {
        send_to: t.googleAds,
        page_location: w.location.href,
      }),
    () => t.snapchat && w.snaptr?.("track", "PAGE_VIEW"),
  ])
}

// The payment result page can be reloaded or opened again, so each order is remembered.
function firstReport(orderId: number) {
  const key = `ta_reported_order_${orderId}`
  try {
    if (localStorage.getItem(key)) return false
    localStorage.setItem(key, "1")
  } catch {
    // Storage is blocked. The order number still lets most services drop a repeat.
  }
  return true
}

// Never pass anything about the student here.
export function trackPurchase(t: Tracking, order: Purchase) {
  if (!Object.keys(t).length || !firstReport(order.orderId)) return
  startTrackers(t)
  const w = window as TrackerWindow
  const { value, items } = order
  const orderId = String(order.orderId)
  const itemIds = items.map((i) => i.id)
  each([
    () =>
      t.googleAnalytics &&
      w.gtag?.("event", "purchase", {
        send_to: t.googleAnalytics,
        transaction_id: orderId,
        value,
        currency: CURRENCY,
        items: items.map((i) => ({
          item_id: i.id,
          item_name: i.name,
          price: i.price,
          quantity: 1,
        })),
      }),
    () =>
      t.googleAds &&
      t.googleAdsLabel &&
      w.gtag?.("event", "conversion", {
        send_to: `${t.googleAds}/${t.googleAdsLabel}`,
        transaction_id: orderId,
        value,
        currency: CURRENCY,
      }),
    () => t.clarity && w.clarity?.("event", "purchase"),
    () => {
      if (!t.hotjar) return
      if (isContentsquare(t.hotjar))
        w._uxa?.push(["trackPageEvent", "purchase"])
      else w.hj?.("event", "purchase")
    },
    () =>
      t.metaPixel &&
      w.fbq?.(
        "track",
        "Purchase",
        {
          value,
          currency: CURRENCY,
          content_type: "product",
          content_ids: itemIds,
        },
        { eventID: `order-${orderId}` }
      ),
    () =>
      t.snapchat &&
      w.snaptr?.("track", "PURCHASE", {
        price: value,
        currency: CURRENCY,
        transaction_id: orderId,
        item_ids: itemIds,
      }),
    () =>
      t.linkedIn &&
      t.linkedInConversion &&
      w.lintrk?.("track", { conversion_id: Number(t.linkedInConversion) }),
  ])
}
