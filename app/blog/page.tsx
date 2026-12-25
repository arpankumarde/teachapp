import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { PageHeader } from "@/components/site/page-header"
import { PostGrid } from "@/components/site/posts"
import { CONTAINER } from "@/components/site/shell"
import { buttonVariants } from "@/components/ui/button"
import { loadPosts } from "@/lib/posts"
import { requireStore } from "@/lib/store"
import { cn } from "@/lib/utils"

const PAGE_SIZE = 12

function pagePath(page: number) {
  return page === 1 ? "/blog" : `/blog?page=${page}`
}

async function load(searchParams: PageProps<"/blog">["searchParams"]) {
  const store = await requireStore()
  const posts = await loadPosts(store.id)
  const { page: raw = "1" } = await searchParams
  const page = typeof raw === "string" && /^[1-9]\d{0,3}$/.test(raw) ? +raw : 0
  const pages = Math.ceil(posts.length / PAGE_SIZE)
  if (page < 1 || page > pages) notFound()
  return {
    store,
    page,
    pages,
    posts: posts.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
  }
}

export async function generateMetadata({
  searchParams,
}: PageProps<"/blog">): Promise<Metadata> {
  const { store, page } = await load(searchParams)
  return {
    title: page === 1 ? "Blog" : `Blog, page ${page}`,
    description: `Articles and updates from ${store.name}.`,
    alternates: { canonical: pagePath(page) },
  }
}

export default async function BlogPage({ searchParams }: PageProps<"/blog">) {
  const { store, page, pages, posts } = await load(searchParams)
  const link = buttonVariants({ variant: "outline", size: "lg" })

  return (
    <>
      <PageHeader
        title="Blog"
        tone="course"
        lede={`Articles and updates from ${store.name}.`}
      />
      <div className={cn(CONTAINER, "flex flex-col gap-8 pt-8")}>
        <PostGrid posts={posts} heading="h2" />
        {pages > 1 && (
          <nav
            aria-label="Blog pages"
            className="flex items-center justify-center gap-4"
          >
            {page > 1 && (
              <Link href={pagePath(page - 1)} rel="prev" className={link}>
                Newer posts
              </Link>
            )}
            <span className="text-sm text-muted-foreground">
              Page {page} of {pages}
            </span>
            {page < pages && (
              <Link href={pagePath(page + 1)} rel="next" className={link}>
                Older posts
              </Link>
            )}
          </nav>
        )}
      </div>
    </>
  )
}
