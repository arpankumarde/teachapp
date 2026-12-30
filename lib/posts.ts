import { cache } from "react"
import { db, hasDatabase } from "./db"
import { dropReads, readThrough } from "./read-through"
import { cacheDel } from "./redis"
import { textStart } from "./rich-text"

// The posts a teacher wrote for this website: blog posts, exam news and any other type
// (lib/post-types.ts). They are managed on Testkart but shown only here. A post has no author of its
// own: it is always the store. Drafts and scheduled posts are not published, so they never leave the
// database.

export type PostCategory = { slug: string; name: string }

export type PostSummary = {
  type: string
  slug: string
  title: string
  // The teacher's own summary, or the start of the post.
  excerpt: string
  coverUrl: string | null
  coverAlt: string
  publishedAt: string
  updatedAt: string
  // By name.
  categories: PostCategory[]
  tags: string[]
}

export type Post = PostSummary & {
  content: string
  // Blank unless the teacher wrote one for search engines.
  seoTitle: string
  seoDescription: string
}

type Row = {
  type: string
  slug: string
  title: string
  excerpt: string
  content: string
  cover_url: string | null
  cover_alt: string
  published_at: Date
  updated_at: Date
  categories: PostCategory[]
  tags: string[]
}

const EXCERPT_LENGTH = 180
// Enough of a post to make an excerpt from, markup included.
const EXCERPT_SOURCE = 2000

const CATEGORIES = `coalesce((
  select json_agg(json_build_object('slug', c.slug, 'name', c.name) order by c.name)
  from store_post_category_links l
  join store_post_categories c on c.id = l.category_id
  where l.post_id = store_posts.id), '[]'::json) as categories`

// The number changes with the shape of PostSummary or Post, so a new release never reads old entries.
function listKey(storeId: number) {
  return `store:posts:3:${storeId}`
}

// Every opened post of a store, by slug.
function postKey(storeId: number) {
  return `store:post:1:${storeId}`
}

export function postPath({ type, slug }: Pick<PostSummary, "type" | "slug">) {
  return `/${type}/${slug}`
}

export function tagPath(tag: string) {
  return `/posts/tag/${encodeURIComponent(tag.toLowerCase())}`
}

// Where all of these posts are listed: the page of their type while there is only one.
export function allPostsPath(posts: PostSummary[]) {
  const types = new Set(posts.map((p) => p.type))
  return types.size === 1 ? `/${posts[0].type}` : "/posts"
}

// Categories are shared by every type; the address dates from when there was only a blog.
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
    type: row.type,
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt.trim() || textStart(row.content, EXCERPT_LENGTH),
    coverUrl: row.cover_url,
    coverAlt: row.cover_alt,
    publishedAt: row.published_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
    categories: row.categories,
    tags: row.tags,
  }
}

const COLUMNS = `type, slug, title, excerpt, cover_url, cover_alt, published_at, updated_at, tags,
  ${CATEGORIES}`

// Newest first, of every type. Throws when the posts cannot be read, so a page of posts answers with
// an error and not with "not found", which search engines would act on.
export const loadPosts = cache(
  async (storeId: number): Promise<PostSummary[]> => {
    if (!storeId || !hasDatabase()) return []
    return readThrough({ key: listKey(storeId) }, async () => {
      const { rows } = await db().query<Row>(
        `select ${COLUMNS}, left(content, ${EXCERPT_SOURCE}) as content
         from store_posts
         where store_id = $1 and published
         order by published_at desc, id desc`,
        [storeId]
      )
      return rows.map(summary)
    })
  }
)

// For pages where posts are an extra, such as the menu: none when it cannot be read.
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
    return readThrough({ key: postKey(storeId), field: slug }, async () => {
      const { rows } = await db().query<
        Row & { seo_title: string; seo_description: string }
      >(
        `select ${COLUMNS}, content, seo_title, seo_description
         from store_posts
         where store_id = $1 and slug = $2 and published`,
        [storeId, slug]
      )
      const row = rows[0]
      return row
        ? {
            ...summary(row),
            content: row.content,
            seoTitle: row.seo_title,
            seoDescription: row.seo_description,
          }
        : null
    })
  }
)

export async function forgetPosts(storeId: number) {
  const keys = [listKey(storeId), postKey(storeId)]
  dropReads(...keys)
  await cacheDel(...keys)
}
