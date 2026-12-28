import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { PageHeader } from "@/components/site/page-header"
import { pagePath, pageOf, PostList } from "@/components/site/post-list"
import { categoriesOf, loadPosts } from "@/lib/posts"
import { requireStore } from "@/lib/store"

async function load(searchParams: PageProps<"/blog">["searchParams"]) {
  const store = await requireStore()
  const posts = await loadPosts(store.id)
  const view = pageOf(posts, (await searchParams).page)
  if (!view) notFound()
  return { store, view, categories: categoriesOf(posts) }
}

export async function generateMetadata({
  searchParams,
}: PageProps<"/blog">): Promise<Metadata> {
  const { store, view } = await load(searchParams)
  return {
    title: view.page === 1 ? "Blog" : `Blog, page ${view.page}`,
    description: `Articles and updates from ${store.name}.`,
    alternates: { canonical: pagePath("/blog", view.page) },
  }
}

export default async function BlogPage({ searchParams }: PageProps<"/blog">) {
  const { store, view, categories } = await load(searchParams)

  return (
    <>
      <PageHeader
        title="Blog"
        tone="course"
        lede={`Articles and updates from ${store.name}.`}
      />
      <PostList path="/blog" view={view} categories={categories} />
    </>
  )
}
