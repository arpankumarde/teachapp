export function attemptHref(
  attemptId: number,
  opts: {
    item: number
    started?: string | null
    live?: string
    duration?: number
  }
) {
  const sp = new URLSearchParams({ item: String(opts.item) })
  if (opts.started) sp.set("started", opts.started)
  if (opts.live) sp.set("live", opts.live)
  if (opts.duration) sp.set("duration", String(opts.duration))
  return `/learn/attempt/${attemptId}?${sp.toString()}`
}

export function resultsHref(itemId: number, live?: string | null) {
  return live
    ? `/learn/results/${itemId}?live=${encodeURIComponent(live)}`
    : `/learn/results/${itemId}`
}
