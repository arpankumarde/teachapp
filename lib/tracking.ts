// The analytics and ad services a teacher connected on Testkart, under My website.
// Testkart's helpers/storeTracking.tsx writes these fields; change both sides together.

const PATTERNS = {
  googleAnalytics: /^G-[A-Z0-9]{6,12}$/,
  clarity: /^[a-z0-9]{8,12}$/i,
  // A Hotjar site ID, or the longer project ID in a Contentsquare tag.
  hotjar: /^(\d{4,9}|[0-9a-f]{10,20})$/,
  metaPixel: /^\d{10,20}$/,
  googleAds: /^AW-\d{8,12}$/,
  googleAdsLabel: /^[\w-]{10,40}$/,
  snapchat: /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/,
  linkedIn: /^\d{4,10}$/,
  linkedInConversion: /^\d{4,12}$/,
} as const

export type Tracking = Partial<Record<keyof typeof PATTERNS, string>>

// The IDs end up in script addresses, so anything not shaped like one is dropped.
export function trackingOf(settings: unknown): Tracking {
  const saved = (settings as { tracking?: Record<string, unknown> } | null)
    ?.tracking
  if (!saved || typeof saved !== "object") return {}
  const tracking: Tracking = {}
  for (const key of Object.keys(PATTERNS) as (keyof Tracking)[]) {
    const value = saved[key]
    if (typeof value === "string" && PATTERNS[key].test(value))
      tracking[key] = value
  }
  return tracking
}
