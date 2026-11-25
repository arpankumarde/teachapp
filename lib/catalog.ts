import { notFound } from "next/navigation"
import { api, ApiError } from "./api"
import { getTenantSlug } from "./tenant"

export type Kind = "course" | "test" | "live" | "notes" | "bundle"
export const KINDS: Kind[] = ["course", "test", "live", "notes", "bundle"]

export type Item = {
  id: number
  slug: string
  title: string
  description?: string | null
  thumbnailUrl?: string | null
  thumbnailImageUrl?: string | null
  price: number
  discountPrice?: number | null
  originalPrice?: number | null
  startTime?: string | null
  itemCount?: number
}

export type Profile = {
  teacher: {
    id: number
    slug: string
    displayName: string
    avatarUrl: string | null
    bio: string | null
    tagline: string | null
    academyName: string | null
  }
  courses: Item[]
  tests: Item[]
  liveTests: Item[]
  products: Item[]
  bundles?: Item[]
}

export const SECTIONS: { kind: Kind; key: keyof Profile; label: string }[] = [
  { kind: "course", key: "courses", label: "Courses" },
  { kind: "test", key: "tests", label: "Test series" },
  { kind: "live", key: "liveTests", label: "Live tests" },
  { kind: "notes", key: "products", label: "Study notes" },
  { kind: "bundle", key: "bundles", label: "Bundles" },
]

export async function getProfile(slug: string) {
  return api<Profile>(
    `teachers/profile?teacherSlug=${encodeURIComponent(slug)}`
  )
}

export async function getTenantProfile(): Promise<Profile> {
  const slug = await getTenantSlug()
  if (!slug) notFound()
  try {
    return await getProfile(slug)
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound()
    throw e
  }
}

export function itemsOf(profile: Profile, kind: Kind): Item[] {
  const section = SECTIONS.find((s) => s.kind === kind)
  return section ? ((profile[section.key] as Item[] | undefined) ?? []) : []
}

// The profile only lists this teacher's public items, so a miss means the
// item belongs to someone else (or is not public) and must not be sold here.
export async function getTenantItem(kind: Kind, slug: string) {
  const profile = await getTenantProfile()
  const item = itemsOf(profile, kind).find((i) => i.slug === slug)
  if (!item) notFound()
  return { profile, item }
}

export function effectivePrice(item: Item) {
  if (item.discountPrice != null && item.discountPrice < item.price)
    return item.discountPrice
  return item.price
}

export function rupees(n: number) {
  return n === 0 ? "Free" : `Rs ${n.toLocaleString("en-IN")}`
}
