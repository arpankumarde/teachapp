import { api } from "./api"
import { appearanceOf, type Appearance } from "./appearance"
import { db, hasDatabase } from "./db"
import {
  classifyHost,
  normaliseHost,
  storeHost,
  TESTKART_WEB_URL,
} from "./hosts"
import { ownPostTypes, type PostType } from "./post-types"
import { cacheDel, cacheGet, cacheSet } from "./redis"
import { themeOf, type Theme } from "./theme"
import { trackingOf, type Tracking } from "./tracking"

// Which store a host belongs to, and what a visitor gets there (PLAN.md section 4).
// Imported by proxy.ts, so nothing here may read request-scoped APIs.

export type Banner = { imageUrl: string; href: string | null; alt: string }

// What the teacher saved on Testkart, under My website. Until they save anything, the
// public details on their profile. Entries cached by an older release lack the later fields.
export type Contact = {
  email: string | null
  phone: string | null
  whatsapp: string | null
  website: string | null
  hours?: string | null
  businessName?: string | null
  address?: string | null
  grievance?: {
    name: string
    role: string | null
    email: string | null
    phone: string | null
  } | null
}

export type Store = {
  id: number
  handle: string
  teacherId: number
  teacherSlug: string
  name: string
  displayName: string
  avatarUrl: string | null
  tagline: string | null
  contact: Contact
  // Uploaded by the teacher into stores.branding.banners. Empty until they do.
  banners: Banner[]
  // Missing on entries cached by an older release.
  tracking?: Tracking
  theme?: Theme | null
  appearance?: Appearance
  // Types the teacher added to the built-in ones.
  postTypes?: PostType[]
}

export type Resolution =
  | { state: "live"; store: Store }
  | { state: "redirect"; to: string; permanent: boolean; keepPath: boolean }
  | { state: "missing" }
  | { state: "unavailable" }
  | { state: "down" }

type Cached = { at: number; value: Resolution }

const FRESH_MS = { hit: 60_000, miss: 30_000 }
const MEMORY_MS = 10_000
const STALE_SECONDS = 24 * 60 * 60
const MEMORY_MAX = 5_000

// On globalThis because Next can load this module separately for pages, routes and
// the proxy, and forgetHandles must clear the copy the pages read.
const globalForStores = globalThis as unknown as {
  teachappStores?: Map<string, Cached>
  teachappStoreReads?: Map<string, Promise<Resolution>>
}
const memory = (globalForStores.teachappStores ??= new Map())
// Lookups under way, so visitors arriving together share one.
const loading = (globalForStores.teachappStoreReads ??= new Map())

// Localhost has its own entry: it can resolve differently from the store's real host.
function handleKey(handle: string, local = false) {
  return `store:handle:${handle}${local ? ":local" : ""}`
}

function domainKey(domain: string, www: boolean) {
  return `store:domain:${www ? "www." : ""}${domain}`
}

// Anyone can send any host name, so the map is emptied rather than left to grow.
function remember(key: string, entry: Cached) {
  if (memory.size >= MEMORY_MAX) memory.clear()
  memory.set(key, entry)
}

function freshFor(value: Resolution) {
  return value.state === "missing" ? FRESH_MS.miss : FRESH_MS.hit
}

function resolverMode() {
  const mode = process.env.STORE_RESOLVER
  if (mode === "stub" || mode === "db") return mode
  return hasDatabase() ? "db" : "stub"
}

// Development only: localhost shows a store itself, even one with a connected domain.
function isLocalDev(host: string) {
  return (
    process.env.NODE_ENV !== "production" &&
    /^(127\.0\.0\.1|([^:]+\.)?localhost)(:\d+)?$/.test(host)
  )
}

function profileRedirect(slug: string | null, fromHost: string): Resolution {
  const url = new URL(slug ? `/expert/${slug}` : "/", TESTKART_WEB_URL)
  url.searchParams.set("utm_source", fromHost)
  url.searchParams.set("utm_medium", "store_redirect")
  url.searchParams.set("utm_campaign", "teachapp_store")
  return { state: "redirect", to: url.toString(), permanent: false, keepPath: false }
}

type Row = {
  id: number
  handle: string
  subdomain_enabled: boolean
  status: string
  via_history: boolean
  branding: unknown
  settings: unknown
  teacher_id: number
  slug: string | null
  display_name: string
  academy_name: string | null
  avatar_url: string | null
  tagline: string | null
  public_email: string | null
  public_phone: string | null
  whatsapp_number: string | null
  website_url: string | null
  teacher_active: boolean
  eligible: boolean
  connected_domain: string | null
}

type ContactRow = Pick<
  Row,
  | "settings"
  | "public_email"
  | "public_phone"
  | "whatsapp_number"
  | "website_url"
>

// Eligibility mirrors Testkart's billing rule (helpers/subscriptionBillingStage.tsx
// isCurrent): the latest active subscription, inside its period or past it with
// live autopay for up to 30 days, on an Individual or Business plan.
const lookupSql = (match: string) => `
  with match as (${match})
  select m.id, m.handle, m.subdomain_enabled, m.status, m.via_history, m.branding, m.settings,
    t.id as teacher_id, t.slug, t.display_name, t.academy_name, t.avatar_url,
    t.tagline, t.public_email, t.public_phone, t.whatsapp_number, t.website_url,
    (t.is_active or (t.suspension_kind is distinct from 'banned'
      and t.suspended_until is not null and t.suspended_until <= now())) as teacher_active,
    coalesce((
      select p.name ilike '%individual%' or p.name ilike '%business%'
      from teacher_subscriptions ts
      join subscription_plans p on p.id = ts.plan_id
      where ts.teacher_id = t.id and ts.status = 'active'
        and (ts.end_date is null or ts.end_date >= now()
          or (ts.mandate_id is not null and ts.mandate_status = 'active'
            and coalesce(ts.auto_renew, false)
            and coalesce(ts.payment_method, '') <> 'admin_trial'
            and ts.end_date > now() - interval '30 days'))
      order by ts.created_at desc
      limit 1
    ), false) as eligible,
    (select d.domain from store_domains d
      where d.store_id = m.id and d.status = 'connected' and d.down_at is null) as connected_domain
  from match m
  join teachers t on t.id = m.teacher_id
  order by m.via_history
  limit 1`

const BY_HANDLE = lookupSql(`
    select s.*, false as via_history from stores s where s.handle = $1
    union all
    select s.*, true from store_handle_history h
      join stores s on s.id = h.store_id
      where h.handle = $1 and h.held_until > now()
  `)

const BY_DOMAIN = lookupSql(`
    select s.*, false as via_history from store_domains sd
      join stores s on s.id = sd.store_id
      where sd.domain = $1 and sd.status in ('verified', 'connected')
  `)

function httpsUrl(raw: unknown) {
  if (typeof raw !== "string") return null
  try {
    const url = new URL(raw)
    return url.protocol === "https:" ? url.toString() : null
  } catch {
    return null
  }
}

// Only https images, and links that stay on the store (a path) or are https.
function bannersOf(branding: unknown): Banner[] {
  const list = (branding as { banners?: unknown } | null)?.banners
  if (!Array.isArray(list)) return []
  return list.slice(0, 8).flatMap((b) => {
    const imageUrl = httpsUrl(b?.imageUrl)
    if (!imageUrl) return []
    const href =
      typeof b?.href === "string" && /^\/(?!\/)/.test(b.href)
        ? b.href
        : httpsUrl(b?.href)
    const alt = typeof b?.alt === "string" ? b.alt.slice(0, 200) : ""
    return [{ imageUrl, href, alt }]
  })
}

// Testkart's helpers/storePages.tsx writes these fields; change both sides together.
function contactOf(row: ContactRow): Contact {
  const website = row.website_url || null
  const saved = (row.settings as { contact?: Record<string, unknown> } | null)
    ?.contact
  if (!saved || typeof saved !== "object")
    return {
      email: row.public_email || null,
      phone: row.public_phone || null,
      whatsapp: row.whatsapp_number || null,
      website,
    }
  const field = (name: string) => {
    const value = saved[name]
    return typeof value === "string" && value.trim() ? value.trim() : null
  }
  const officer = field("grievanceName")
  return {
    email: field("supportEmail"),
    phone: field("supportPhone"),
    whatsapp: field("supportWhatsapp"),
    website,
    hours: field("supportHours"),
    businessName: field("businessName"),
    address: field("address"),
    grievance: officer
      ? {
          name: officer,
          role: field("grievanceRole"),
          email: field("grievanceEmail"),
          phone: field("grievancePhone"),
        }
      : null,
  }
}

function toDomain(domain: string, permanent: boolean): Resolution {
  return {
    state: "redirect",
    to: `https://www.${domain}`,
    permanent,
    keepPath: true,
  }
}

async function lookupHandle(handle: string, host: string): Promise<Resolution> {
  const { rows } = await db().query<Row>(BY_HANDLE, [handle])
  const row = rows[0]
  if (!row) return { state: "missing" }
  if (!row.teacher_active) return { state: "unavailable" }
  if (row.via_history) {
    return {
      state: "redirect",
      to: `https://${storeHost(row.handle)}`,
      permanent: true,
      keepPath: true,
    }
  }
  if (row.status !== "active" || !row.eligible)
    return profileRedirect(row.slug, host)
  if (row.connected_domain) {
    return isLocalDev(host)
      ? liveStore(row)
      : toDomain(row.connected_domain, false)
  }
  if (!row.subdomain_enabled) return profileRedirect(row.slug, host)
  return liveStore(row)
}

// www is the store's address; the bare domain only redirects to it.
async function lookupDomain(
  domain: string,
  www: boolean,
  host: string
): Promise<Resolution> {
  const { rows } = await db().query<Row>(BY_DOMAIN, [domain])
  const row = rows[0]
  if (!row) return { state: "missing" }
  if (!row.teacher_active) return { state: "unavailable" }
  if (row.status !== "active" || !row.eligible)
    return profileRedirect(row.slug, host)
  return www ? liveStore(row) : toDomain(domain, true)
}

function liveStore(row: Row): Resolution {
  if (!row.slug) return { state: "unavailable" }
  return {
    state: "live",
    store: {
      id: row.id,
      handle: row.handle,
      teacherId: row.teacher_id,
      teacherSlug: row.slug,
      name: row.academy_name || row.display_name,
      displayName: row.display_name,
      avatarUrl: row.avatar_url,
      tagline: row.tagline,
      contact: contactOf(row),
      banners: bannersOf(row.branding),
      tracking: trackingOf(row.settings),
      theme: themeOf(row.branding),
      appearance: appearanceOf(row.branding),
      postTypes: ownPostTypes(row.settings),
    },
  }
}

const CONTACT_BY_TEACHER = `
  select s.settings, t.public_email, t.public_phone, t.whatsapp_number, t.website_url
  from teachers t
  left join stores s on s.teacher_id = t.id
  where t.id = $1
  order by s.status = 'active' desc nulls last
  limit 1`

// The profile API leaves out contact details, so the stub reads the saved ones from
// the database when there is one.
async function stubContact(
  teacherId: number,
  website: string | null
): Promise<Contact> {
  const none = { email: null, phone: null, whatsapp: null, website }
  if (!hasDatabase()) return none
  try {
    const { rows } = await db().query<ContactRow>(CONTACT_BY_TEACHER, [
      teacherId,
    ])
    return rows[0] ? contactOf(rows[0]) : none
  } catch (e) {
    console.error(
      "[store] stub contact lookup failed",
      e instanceof Error ? e.message : e
    )
    return none
  }
}

// Development stand-in until the stores table exists: the store name is the teacher's slug.
async function lookupStub(handle: string): Promise<Resolution> {
  try {
    const { teacher } = await api<{
      teacher: {
        id: number
        slug: string
        displayName: string
        academyName: string | null
        avatarUrl: string | null
        tagline: string | null
        websiteUrl?: string | null
      }
    }>(`teachers/profile?teacherSlug=${encodeURIComponent(handle)}`)
    return {
      state: "live",
      store: {
        id: 0,
        handle,
        teacherId: teacher.id,
        teacherSlug: teacher.slug,
        name: teacher.academyName || teacher.displayName,
        displayName: teacher.displayName,
        avatarUrl: teacher.avatarUrl,
        tagline: teacher.tagline,
        contact: await stubContact(teacher.id, teacher.websiteUrl || null),
        banners: [],
      },
    }
  } catch (e) {
    if (e instanceof Error && "status" in e && e.status === 404)
      return { state: "missing" }
    throw e
  }
}

async function resolveCached(
  key: string,
  load: () => Promise<Resolution>
): Promise<Resolution> {
  const now = Date.now()

  const mem = memory.get(key)
  if (mem && now - mem.at < MEMORY_MS) return mem.value

  const shared = await cacheGet<Cached>(key)
  if (shared && now - shared.at < freshFor(shared.value)) {
    remember(key, { at: now, value: shared.value })
    return shared.value
  }

  const running = loading.get(key)
  if (running) return running

  async function read(): Promise<Resolution> {
    try {
      const value = await load()
      // Forgotten while it was being read: this copy may already be old.
      if (loading.get(key) === promise) {
        remember(key, { at: now, value })
        await cacheSet(
          key,
          { at: now, value },
          value.state === "missing" ? FRESH_MS.miss / 1000 : STALE_SECONDS
        )
      }
      return value
    } catch (e) {
      console.error(
        "[store] lookup failed",
        key,
        e instanceof Error ? e.message : e
      )
      const stale = [mem, shared].find(
        (c): c is Cached => !!c && now - c.at < STALE_SECONDS * 1000
      )
      return stale?.value ?? { state: "down" }
    }
  }
  const promise: Promise<Resolution> = read().finally(() => {
    if (loading.get(key) === promise) loading.delete(key)
  })
  loading.set(key, promise)
  return promise
}

export async function resolveHost(rawHost: string): Promise<Resolution> {
  const host = normaliseHost(rawHost)
  const kind = classifyHost(host)
  if (kind.kind === "store") {
    return resolveCached(handleKey(kind.handle, isLocalDev(host)), () =>
      resolverMode() === "db"
        ? lookupHandle(kind.handle, host)
        : lookupStub(kind.handle)
    )
  }
  if (kind.kind === "custom" && resolverMode() === "db") {
    return resolveCached(domainKey(kind.domain, kind.www), () =>
      lookupDomain(kind.domain, kind.www, host)
    )
  }
  return { state: "missing" }
}

async function forget(keys: string[]) {
  for (const k of keys) {
    memory.delete(k)
    loading.delete(k)
  }
  await cacheDel(...keys)
}

export async function forgetHandles(handles: string[]) {
  await forget(handles.flatMap((h) => [handleKey(h), handleKey(h, true)]))
}

export async function forgetDomains(domains: string[]) {
  await forget(domains.flatMap((d) => [domainKey(d, false), domainKey(d, true)]))
}
