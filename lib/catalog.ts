import { cache } from "react"
import { notFound } from "next/navigation"
import { api, ApiError } from "./api"
import { FRESH, query, readCatalog } from "./catalog-cache"
import { loadProfile } from "./catalog-queries"
import { requireStore, type StoreContext } from "./store"
import { effectivePrice, type Item, type Kind, type Shelf } from "./product"

export * from "./product"

export type Profile = {
  teacher: {
    id: number
    slug: string
    displayName: string
    avatarUrl: string | null
    bio: string | null
    tagline: string | null
    academyName: string | null
    languages?: string[]
    location?: string | null
    expertiseAreas?: string[]
    yearsOfExperience?: number | null
    websiteUrl?: string | null
    socialLinks?: Partial<Record<SocialNetwork, string>> | null
    joinedAt?: string | null
  }
  followerCount?: number
  // Only true when asked with that student's token.
  isFollowing?: boolean
  courses: Item[]
  tests: Item[]
  liveTests: Item[]
  products: Item[]
  bundles?: Item[]
}

export type SocialNetwork =
  "youtube" | "instagram" | "telegram" | "facebook" | "twitter" | "linkedin"

export type Section = {
  kind: Kind
  key: keyof Profile
  label: string
  path: string
  blurb: string
}

// `path` is the listing page; item pages live at /<kind>/<slug>.
export const SECTIONS: Section[] = [
  {
    kind: "course",
    key: "courses",
    label: "Courses",
    path: "courses",
    blurb: "Recorded lessons you can watch at your own pace.",
  },
  {
    kind: "test",
    key: "tests",
    label: "Test series",
    path: "test-series",
    blurb: "Full mock tests on the latest exam pattern, with solutions.",
  },
  {
    kind: "live",
    key: "liveTests",
    label: "Live tests",
    path: "live-tests",
    blurb: "Scheduled tests everyone takes at the same time, with a rank.",
  },
  {
    kind: "notes",
    key: "products",
    label: "Study notes",
    path: "study-notes",
    blurb: "PDF notes and question banks to read and revise from.",
  },
  {
    kind: "bundle",
    key: "bundles",
    label: "Bundles",
    path: "bundles",
    blurb: "Several products together at one price.",
  },
]

export function sectionByPath(path: string) {
  return SECTIONS.find((s) => s.path === path) ?? null
}

export function teacherTag(slug: string) {
  return `teacher:${slug}`
}

export const getProfile = cache((slug: string) =>
  readCatalog<Profile>(
    slug,
    "profile",
    FRESH.profile,
    async () => (await loadProfile(query, slug)) as Profile | null,
    () =>
      api<Profile>(`teachers/profile?teacherSlug=${encodeURIComponent(slug)}`, {
        tags: [teacherTag(slug)],
      })
  )
)

// The shared profile above is cached for everyone, so a student's own follow is
// asked for separately.
export async function getFollow(slug: string, token: string) {
  try {
    const p = await api<Profile>(
      `teachers/profile?teacherSlug=${encodeURIComponent(slug)}`,
      { token }
    )
    return { following: !!p.isFollowing, followers: p.followerCount ?? 0 }
  } catch {
    return null
  }
}

export async function getStoreProfile(): Promise<
  Profile & { store: StoreContext }
> {
  const store = await requireStore()
  try {
    return { ...(await getProfile(store.teacherSlug)), store }
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound()
    throw e
  }
}

export function itemsOf(profile: Profile, kind: Kind): Item[] {
  const section = SECTIONS.find((s) => s.kind === kind)
  return section ? ((profile[section.key] as Item[] | undefined) ?? []) : []
}

export function shelvesOf(profile: Profile): Shelf[] {
  return SECTIONS.map(({ kind, label, path }) => ({
    kind,
    label,
    path,
    items: itemsOf(profile, kind),
  })).filter((s) => s.items.length > 0)
}

export function freeShelvesOf(profile: Profile): Shelf[] {
  return shelvesOf(profile)
    .map((s) => ({
      ...s,
      items: s.items.filter((i) => effectivePrice(i) === 0),
    }))
    .filter((s) => s.items.length > 0)
}

// The profile only lists this teacher's public items, so a miss means the
// item belongs to someone else (or is not public) and must not be sold here.
export async function getStoreItem(kind: Kind, slug: string) {
  const profile = await getStoreProfile()
  const item = itemsOf(profile, kind).find((i) => i.slug === slug)
  if (!item) notFound()
  return { profile, item }
}
