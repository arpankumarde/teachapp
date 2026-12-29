// Screen, touch and device details the User-Agent no longer carries, and where the visit came
// from. The browser writes them (components/client-context.tsx) and lib/caller.ts passes them on
// to Testkart, whose helpers/orderClientInfo.tsx reads them for orders, forms, event
// registrations and contact messages; change both sides together.
export const CLIENT_CONTEXT_COOKIE = "ta_cctx"

// Source label, UTM source, medium and campaign, referring site, landing path.
export type Source = Partial<
  Record<"r" | "us" | "um" | "uc" | "rh" | "lp", string>
>

// Payment pages send the student back here, which says nothing about where they came from.
const PAYMENT_HOSTS = /(^|\.)(payu\.in|cashfree\.com)$/

function tag(value: string | null) {
  const text = value?.trim().toLowerCase() ?? ""
  return /^[a-z0-9][a-z0-9_.-]{0,59}$/.test(text) ? text : undefined
}

function hostOf(referrer: string, ownHost: string) {
  let host: string
  try {
    host = new URL(referrer).hostname.toLowerCase().replace(/^www\./, "")
  } catch {
    return undefined
  }
  const own = ownHost.toLowerCase().replace(/^www\./, "")
  return host === own ||
    PAYMENT_HOSTS.test(host) ||
    !/^[a-z0-9][a-z0-9.-]{0,79}$/.test(host)
    ? undefined
    : host
}

export function sourceOf(page: URL, referrer: string): Source {
  const query = page.searchParams
  const fromAds = !query.get("utm_source") && query.has("gclid")
  const us = fromAds ? "google" : tag(query.get("utm_source"))
  const um = fromAds ? "cpc" : tag(query.get("utm_medium"))
  const rh = hostOf(referrer, page.hostname)
  return {
    r: us ?? rh,
    us,
    um,
    uc: tag(query.get("utm_campaign")),
    rh,
    lp: page.pathname.slice(0, 120),
  }
}
