// Host and store-name rules. Pure, so proxy.ts, pages and (later) the console form share them.

export const ROOT_DOMAIN = (
  process.env.TEACHAPP_ROOT_DOMAIN ?? "teachapp.in"
).toLowerCase()

export const APP_HOST = (
  process.env.TEACHAPP_APP_HOST ?? `app.${ROOT_DOMAIN}`
).toLowerCase()

export const LANDING_URL =
  process.env.TEACHAPP_LANDING_URL ?? `https://${ROOT_DOMAIN}`

export const TESTKART_WEB_URL = "https://testkart.in"

export function poweredByUrl(storeHost: string) {
  const url = new URL(LANDING_URL)
  url.searchParams.set("utm_source", storeHost)
  url.searchParams.set("utm_medium", "store_footer")
  url.searchParams.set("utm_campaign", "powered_by")
  return url.toString()
}

const RESERVED = new Set([
  "app",
  "www",
  "api",
  "admin",
  "mail",
  "cdn",
  "static",
  "assets",
  "media",
  "upload",
  "files",
  "status",
  "help",
  "support",
  "docs",
  "blog",
  "store",
  "shop",
  "pay",
  "checkout",
  "billing",
  "login",
  "auth",
  "account",
  "dashboard",
  "teacher",
  "student",
  "staging",
  "dev",
  "test",
  "demo",
  "domains",
  "testkart",
  "teachapp",
  "digikind",
])

const NAME_PATTERN = /^[a-z0-9](?:[a-z0-9]|-(?!-))*[a-z0-9]$/

// Why a store name cannot be used, or null when the shape is fine. Whether it is
// free, or held by another teacher's profile slug, is a database question.
export function storeNameProblem(name: string): string | null {
  if (name.length < 3 || name.length > 30)
    return "Use 3 to 30 characters."
  if (!NAME_PATTERN.test(name))
    return "Use lowercase letters, digits and single hyphens, starting and ending with a letter or digit."
  if (RESERVED.has(name)) return "This name is reserved."
  return null
}

export type HostKind =
  | { kind: "app" }
  | { kind: "store"; handle: string }
  | { kind: "custom"; domain: string; www: boolean }
  | { kind: "other" }

export function normaliseHost(raw: string) {
  return raw.trim().toLowerCase().split(",")[0].trim().replace(/\.$/, "")
}

function bareHost(host: string) {
  return host.replace(/:\d+$/, "")
}

export function classifyHost(raw: string): HostKind {
  const host = bareHost(normaliseHost(raw))
  if (host === bareHost(APP_HOST)) return { kind: "app" }

  if (host.endsWith(`.${ROOT_DOMAIN}`)) {
    const handle = host.slice(0, -(ROOT_DOMAIN.length + 1))
    if (handle === "app") return { kind: "app" }
    if (!handle.includes(".") && !storeNameProblem(handle))
      return { kind: "store", handle }
    return { kind: "other" }
  }

  // Plain localhost serves one store in development.
  if (host === "localhost" || host === "127.0.0.1") {
    const handle = process.env.DEV_STORE_HANDLE
    return handle ? { kind: "store", handle } : { kind: "other" }
  }

  const www = host.startsWith("www.")
  const domain = www ? host.slice(4) : host
  return isCustomDomain(domain)
    ? { kind: "custom", domain, www }
    : { kind: "other" }
}

// Teachers' records point at <store code>.domains.teachapp.in (CUSTOM-DOMAINS.md).
export function connectTarget(code: string) {
  return `${code}.domains.${ROOT_DOMAIN}`
}

const DOMAIN_PATTERN =
  /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:[a-z]{2,63}|xn--[a-z0-9-]{1,59})$/

// A bare domain a teacher could own: never www, and never one of ours.
export function isCustomDomain(domain: string) {
  if (domain.length > 249 || !DOMAIN_PATTERN.test(domain)) return false
  if (domain.startsWith("www.")) return false
  return ![ROOT_DOMAIN, "testkart.in"].some(
    (own) => domain === own || domain.endsWith(`.${own}`)
  )
}

export function storeHost(handle: string) {
  return `${handle}.${ROOT_DOMAIN}`
}
