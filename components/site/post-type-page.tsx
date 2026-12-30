import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { DEFAULT_APPEARANCE, isAlwaysShown } from "@/lib/appearance"
import { categoriesOf, loadPosts, type PostSummary } from "@/lib/posts"
import { requireStore } from "@/lib/store"
import { PageHeader } from "./page-header"
import { pageOf, pagePath, PostList } from "./post-list"
import { CONTAINER } from "./shell"

// A page listing posts: every one of them, or those of one type.
export type PostListing = {
  // Its id in the store's menu, lib/site-links.ts.
  id: string
  path: string
  title: string
  matches: (post: PostSummary) => boolean
}

type Search = Promise<{ page?: string | string[] }>

async function load({ id, matches }: PostListing, searchParams: Search) {
  const store = await requireStore()
  const posts = (await loadPosts(store.id)).filter(matches)
  const { page } = await searchParams
  const view = pageOf(posts, page)
  // A page the teacher always wants in the menu opens before its first post too.
  const appearance = store.appearance ?? DEFAULT_APPEARANCE
  const empty = !posts.length && !page && isAlwaysShown(appearance, id)
  if (!view && !empty) notFound()
  return { store, posts, view }
}

export async function postListingMetadata(
  listing: PostListing,
  searchParams: Search
): Promise<Metadata> {
  const { store, view } = await load(listing, searchParams)
  const { title, path } = listing
  const page = view?.page ?? 1
  return {
    title: page === 1 ? title : `${title}, page ${page}`,
    description: `Articles and updates from ${store.name}.`,
    alternates: { canonical: pagePath(path, page) },
    robots: view ? undefined : { index: false },
  }
}

export async function PostListingPage({
  listing,
  searchParams,
}: {
  listing: PostListing
  searchParams: Search
}) {
  const { store, posts, view } = await load(listing, searchParams)
  const { title, path } = listing
  return (
    <>
      <PageHeader
        title={title}
        tone="course"
        lede={`Articles and updates from ${store.name}.`}
      />
      {view ? (
        <PostList
          path={path}
          view={view}
          categories={categoriesOf(posts)}
          all={{ href: path, label: "All" }}
        />
      ) : (
        <p className={`${CONTAINER} pt-8 text-lg text-muted-foreground`}>
          Nothing here yet. Please check back soon.
        </p>
      )}
    </>
  )
}
