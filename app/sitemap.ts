import type { MetadataRoute } from "next"
import { freeShelvesOf, getProfile, shelvesOf } from "@/lib/catalog"
import { getStorePolicies, POLICIES } from "@/lib/policies"
import { getStore } from "@/lib/store"

// The home page, listing and info pages, and every public product of this store only.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const store = await getStore()
  if (!store) return []
  const [profile, policies] = await Promise.all([
    getProfile(store.teacherSlug).catch(() => null),
    getStorePolicies(store.id),
  ])
  if (!profile) return [{ url: `${store.origin}/` }]

  const shelves = shelvesOf(profile)
  const url = (path: string) => `${store.origin}${path}`

  return [
    { url: url("/"), changeFrequency: "daily", priority: 1 },
    ...shelves.map((s) => ({
      url: url(`/${s.path}`),
      changeFrequency: "daily" as const,
      priority: 0.8,
    })),
    ...(freeShelvesOf(profile).length ? [{ url: url("/free"), priority: 0.6 }] : []),
    { url: url("/about"), priority: 0.5 },
    ...shelves.flatMap((s) =>
      s.items.map((item) => ({
        url: url(`/${s.kind}/${encodeURIComponent(item.slug)}`),
        changeFrequency: "weekly" as const,
        priority: 0.7,
      }))
    ),
    ...POLICIES.filter((p) => policies[p.kind]).map((p) => ({
      url: url(p.path),
      priority: 0.2,
    })),
  ]
}
