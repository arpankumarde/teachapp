import { cache } from "react"
import { db, hasDatabase } from "./db"
import { cacheDel, cacheGet, cacheSet } from "./redis"
import { textStart } from "./rich-text"

// The blog posts a teacher wrote for this website. They are managed on Testkart but shown only
// here. A post has no author of its own: it is always the store.

export type PostCategory = { slug: string; name: string }

export type PostSummary = {
  slug: string
  title: string
  // The teacher's own summary, or the start of the post.
  excerpt: string
  coverUrl: string | null
  publishedAt: string
  updatedAt: string
  // By name.
  categories: PostCategory[]
}

export type Post = PostSummary & { content: string }

type Row = {
  slug: string
  title: string
  excerpt: string
  content: string
  cover_url: string | null
  published_at: Date
  updated_at: Date
  categories: PostCategory[]
}

const TTL_SECONDS = 300
const EXCERPT_LENGTH = 180
// Enough of a post to make an excerpt from, markup included.
const EXCERPT_SOURCE = 2000

const CATEGORIES = `coalesce((
  select json_agg(json_build_object('slug', c.slug, 'name', c.name) order by c.name)
  from store_post_category_links l
  join store_post_categories c on c.id = l.category_id
  where l.post_id = store_posts.id), '[]'::json) as categories`

// The number changes with the shape of PostSummary, so a new release never reads old entries.
function key(storeId: number) {
  return `store:posts:2:${storeId}`
}

export function postPath(slug: string) {
  return `/blog/${slug}`
}

export function categoryPath(slug: string) {
  return `/blog/category/${slug}`
}

// The categories these posts are in, by name. One without a published post is not among them.
export function categoriesOf(posts: PostSummary[]): PostCategory[] {
  const bySlug = new Map(
    posts.flatMap((p) => p.categories).map((c) => [c.slug, c])
  )
  return [...bySlug.values()].sort((a, b) => a.name.localeCompare(b.name))
}

export function postDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  })
}

function summary(row: Row): PostSummary {
  return {
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt.trim() || textStart(row.content, EXCERPT_LENGTH),
    coverUrl: row.cover_url,
    publishedAt: row.published_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
    categories: row.categories,
  }
}

// Newest first. Throws when the database cannot be read, so the blog page answers with an
// error and not with "not found", which search engines would act on.
export const loadPosts = cache(
  async (storeId: number): Promise<PostSummary[]> => {
    if (!storeId || !hasDatabase()) return []
    const cached = await cacheGet<PostSummary[]>(key(storeId))
    if (cached) return cached
    const { rows } = await db().query<Row>(
      `select slug, title, excerpt, left(content, ${EXCERPT_SOURCE}) as content,
         cover_url, published_at, updated_at, ${CATEGORIES}
       from store_posts
       where store_id = $1 and published
       order by published_at desc, id desc`,
      [storeId]
    )
    const posts = rows.map(summary)
    await cacheSet(key(storeId), posts, TTL_SECONDS)
    return posts
  }
)

// For pages where the blog is an extra, such as the menu: none when it cannot be read.
export const getPosts = cache(
  async (storeId: number): Promise<PostSummary[]> => {
    try {
      return await loadPosts(storeId)
    } catch (e) {
      console.error("[posts]", e instanceof Error ? e.message : e)
      return []
    }
  }
)

export const getPost = cache(
  async (storeId: number, slug: string): Promise<Post | null> => {
    if (!storeId || !hasDatabase()) return null
    const { rows } = await db().query<Row>(
      `select slug, title, excerpt, content, cover_url, published_at, updated_at,
         ${CATEGORIES}
       from store_posts
       where store_id = $1 and slug = $2 and published`,
      [storeId, slug]
    )
    return rows[0] ? { ...summary(rows[0]), content: rows[0].content } : null
  }
)

export async function forgetPosts(storeId: number) {
  await cacheDel(key(storeId))
}
