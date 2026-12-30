import Link from "next/link"
import { PostGrid } from "@/components/site/posts"
import { CONTAINER } from "@/components/site/shell"
import { buttonVariants } from "@/components/ui/button"
import { categoryPath, type PostCategory, type PostSummary } from "@/lib/posts"
import { cn } from "@/lib/utils"

const PAGE_SIZE = 12

type PostPage = { page: number; pages: number; posts: PostSummary[] }

// One page of the posts, or null when the address asks for a page that is not there. Without posts
// there is no first page either.
export function pageOf(
  posts: PostSummary[],
  raw: string | string[] = "1"
): PostPage | null {
  const page = typeof raw === "string" && /^[1-9]\d{0,3}$/.test(raw) ? +raw : 0
  const pages = Math.ceil(posts.length / PAGE_SIZE)
  if (page < 1 || page > pages) return null
  return {
    page,
    pages,
    posts: posts.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
  }
}

export function pagePath(path: string, page: number) {
  return page === 1 ? path : `${path}?page=${page}`
}

function CategoryLinks({
  categories,
  path,
  all,
}: {
  categories: PostCategory[]
  path: string
  all: { href: string; label: string }
}) {
  const links = [
    all,
    ...categories.map((c) => ({ href: categoryPath(c.slug), label: c.name })),
  ]
  return (
    <nav aria-label="Categories">
      <ul className="-mx-1 flex gap-2 overflow-x-auto p-1 sm:flex-wrap">
        {links.map(({ href, label }) => (
          <li key={href} className="shrink-0 sm:shrink">
            <Link
              href={href}
              aria-current={href === path ? "page" : undefined}
              className="block rounded-lg border bg-card px-3 py-1.5 text-[0.9375rem] font-semibold outline-none hover:border-primary hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/40 aria-[current=page]:border-primary aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground"
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}

export function PostList({
  path,
  view: { page, pages, posts },
  categories,
  all,
}: {
  path: string
  view: PostPage
  categories: PostCategory[]
  // The link before the categories, to the list without one.
  all: { href: string; label: string }
}) {
  const link = buttonVariants({ variant: "outline", size: "lg" })
  return (
    <div className={cn(CONTAINER, "flex flex-col gap-8 pt-8")}>
      {categories.length > 0 && (
        <CategoryLinks categories={categories} path={path} all={all} />
      )}
      <PostGrid posts={posts} heading="h2" />
      {pages > 1 && (
        <nav
          aria-label="Pages of posts"
          className="flex items-center justify-center gap-4"
        >
          {page > 1 && (
            <Link href={pagePath(path, page - 1)} rel="prev" className={link}>
              Newer posts
            </Link>
          )}
          <span className="text-sm text-muted-foreground">
            Page {page} of {pages}
          </span>
          {page < pages && (
            <Link href={pagePath(path, page + 1)} rel="next" className={link}>
              Older posts
            </Link>
          )}
        </nav>
      )}
    </div>
  )
}
