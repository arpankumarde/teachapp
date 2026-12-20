// Turns a Testkart error payload into the text a store shows. Stores are
// white-label, so Testkart's own name is taken out of its messages.

function unbrand(text: string) {
  return text
    .replace(/\ba Testkart (account|order)\b/gi, "an $1")
    .replace(/\bTestkart support\b/gi, "support")
    .replace(/\s+(on|to|for|in|from|with) Testkart\b/gi, "")
    .replace(/\bTestkart(?:'s)?\s+/gi, "")
}

// The backend also answers some expired sessions with a 500 that says so.
export function isAuthError(status: number, message: string) {
  return (
    status === 401 ||
    /not authenticated|jwt expired|session expired/i.test(message)
  )
}

export function apiErrorMessage(payload: unknown, status: number) {
  if (payload && typeof payload === "object") {
    const p = payload as { error?: unknown; details?: unknown }
    if (typeof p.details === "string") return unbrand(p.details)
    if (typeof p.error === "string") return unbrand(p.error)
    if (Array.isArray(p.error)) {
      return unbrand(
        p.error.map((e) => (typeof e === "string" ? e : e?.message)).join(", ")
      )
    }
  }
  return `Request failed (${status})`
}
