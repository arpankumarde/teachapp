import Link from "next/link"
import {
  PostColumns,
  ProductsCard,
  StickyCards,
  TagsCard,
} from "@/components/site/post-sidebar"
import { PostGrid } from "@/components/site/posts"
import { CONTAINER } from "@/components/site/shell"
import { buttonVariants } from "@/components/ui/button"
import { getPosts, type PostSummary } from "@/lib/posts"
import { requireStore } from "@/lib/store"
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

export async function PostList({
  path,
  view: { page, pages, posts },
}: {
  path: string
  view: PostPage
}) {
  const link = buttonVariants({ variant: "outline" })
  // Tag pages list posts of every type, so they are counted over all of them.
  const everyPost = await getPosts((await requireStore()).id)
  return (
    <PostColumns
      className={cn(CONTAINER, "pt-4 sm:pt-6")}
      sidebar={
        <>
          <StickyCards>
            <ProductsCard text="" count={4} />
            <TagsCard posts={everyPost} path={path} />
          </StickyCards>
        </>
      }
    >
      <PostGrid posts={posts} heading="h2" narrow />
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
    </PostColumns>
  )
}
