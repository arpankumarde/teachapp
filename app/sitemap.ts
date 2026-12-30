import type { MetadataRoute } from "next"
import { freeShelvesOf, getProfile, shelvesOf } from "@/lib/catalog"
import { eventPath, getEvents, splitEvents } from "@/lib/events"
import { getStorePages } from "@/lib/policies"
import {
  allPostsPath,
  categoriesOf,
  categoryPath,
  getPosts,
  postPath,
} from "@/lib/posts"
import { getStore } from "@/lib/store"

// The home page, listing and info pages, and every public product, post and coming event of this store only.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const store = await getStore()
  if (!store) return []
  const [profile, pages, posts, events] = await Promise.all([
    getProfile(store.teacherSlug).catch(() => null),
    getStorePages(store.id),
    getPosts(store.id),
    getEvents(store.id),
  ])
  if (!profile) return [{ url: `${store.origin}/` }]

  const { upcoming } = splitEvents(events)
  const shelves = shelvesOf(profile)
  const url = (path: string) => `${store.origin}${path}`

  return [
    { url: url("/"), changeFrequency: "daily", priority: 1 },
    ...shelves.map((s) => ({
      url: url(`/${s.path}`),
      changeFrequency: "daily" as const,
      priority: 0.8,
    })),
    ...(freeShelvesOf(profile).length
      ? [{ url: url("/free"), priority: 0.6 }]
      : []),
    ...(shelves.length ? [{ url: url("/shop"), priority: 0.6 }] : []),
    { url: url("/about"), priority: 0.5 },
    { url: url("/contact"), priority: 0.5 },
    ...shelves.flatMap((s) =>
      s.items.map((item) => ({
        url: url(`/${s.kind}/${encodeURIComponent(item.slug)}`),
        changeFrequency: "weekly" as const,
        priority: 0.7,
      }))
    ),
    ...[
      ...new Set([
        ...(posts.length ? [allPostsPath(posts)] : []),
        ...posts.map((p) => `/${p.type}`),
      ]),
    ].map((path) => ({
      url: url(path),
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
    ...categoriesOf(posts).map((c) => ({
      url: url(categoryPath(c.slug)),
      changeFrequency: "weekly" as const,
      priority: 0.5,
    })),
    ...posts.map((p) => ({
      url: url(postPath(p)),
      lastModified: p.updatedAt,
      priority: 0.6,
    })),
    ...(upcoming.length
      ? [
          {
            url: url("/events"),
            changeFrequency: "daily" as const,
            priority: 0.6,
          },
        ]
      : []),
    ...upcoming.map((e) => ({
      url: url(eventPath(e.slug)),
      lastModified: e.updatedAt,
      priority: 0.6,
    })),
    ...pages.map((p) => ({
      url: url(p.path),
      priority: 0.2,
    })),
  ]
}
