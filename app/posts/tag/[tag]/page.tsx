import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { PageHeader } from "@/components/site/page-header"
import { pageOf, pagePath, PostList } from "@/components/site/post-list"
import { allPostsPath, categoriesOf, loadPosts, tagPath } from "@/lib/posts"
import { requireStore } from "@/lib/store"

type Props = PageProps<"/posts/tag/[tag]">

function decoded(raw: string) {
  try {
    return decodeURIComponent(raw).toLowerCase()
  } catch {
    return ""
  }
}

async function load({ params, searchParams }: Props) {
  const store = await requireStore()
  const wanted = decoded((await params).tag)
  const posts = await loadPosts(store.id)
  const tagged = posts.filter((p) =>
    p.tags.some((t) => t.toLowerCase() === wanted)
  )
  const view = pageOf(tagged, (await searchParams).page)
  if (!view) notFound()
  return {
    view,
    tag: tagged[0].tags.find((t) => t.toLowerCase() === wanted) ?? wanted,
    path: tagPath(wanted),
    categories: categoriesOf(posts),
    all: { href: allPostsPath(posts), label: "All posts" },
    lede: `Posts tagged ${wanted} from ${store.name}.`,
  }
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { tag, view, path, lede } = await load(props)
  return {
    title: view.page === 1 ? tag : `${tag}, page ${view.page}`,
    description: lede,
    alternates: { canonical: pagePath(path, view.page) },
    // The posts themselves are what search engines should list.
    robots: { index: false, follow: true },
  }
}

export default async function TagPage(props: Props) {
  const { tag, view, path, lede, categories, all } = await load(props)
  return (
    <>
      <PageHeader title={tag} tone="course" lede={lede} />
      <PostList path={path} view={view} categories={categories} all={all} />
    </>
  )
}
