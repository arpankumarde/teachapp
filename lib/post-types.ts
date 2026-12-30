// The kinds of posts a store can have. Pure, so pages and client components share it.
//
// Teachers add their own types. The old ones below are the same list as in Testkart's
// helpers/storePosts.tsx, for posts written before that; change both together.
// The slug is the first part of the address: /<slug> lists the posts and /<slug>/<post> opens one.

export type PostType = { slug: string; label: string }

export const DEFAULT_POST_TYPE = "blog"

const OLD: PostType[] = [
  { slug: "blog", label: "Blog" },
  { slug: "exam-news", label: "Exam news" },
  { slug: "current-affairs", label: "Current affairs" },
  { slug: "articles", label: "Articles" },
  { slug: "study-updates", label: "Study updates" },
  { slug: "exam-notifications", label: "Exam notifications" },
]

// The teacher's own types, saved by Testkart in stores.settings.postTypes.
export function ownPostTypes(settings: unknown): PostType[] {
  const raw = (settings as { postTypes?: unknown } | null)?.postTypes
  if (!Array.isArray(raw)) return []
  return raw.flatMap((t) =>
    typeof t?.slug === "string" &&
    /^[a-z0-9]+(-[a-z0-9]+)*$/.test(t.slug) &&
    typeof t?.name === "string"
      ? [{ slug: t.slug, label: t.name }]
      : []
  )
}

// An old type the teacher renamed is among their own, under the same slug.
export function postTypes(own: PostType[] = []): PostType[] {
  return [
    ...OLD.filter(({ slug }) => !own.some((t) => t.slug === slug)),
    ...own,
  ]
}

export function findPostType(slug: string, own?: PostType[]) {
  return postTypes(own).find((t) => t.slug === slug) ?? null
}
