import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { PageHeader } from "@/components/site/page-header"
import { pageOf, pagePath, PostList } from "@/components/site/post-list"
import { categoriesOf, categoryPath, loadPosts } from "@/lib/posts"
import { requireStore } from "@/lib/store"

type Props = PageProps<"/blog/category/[category]">

async function load({ params, searchParams }: Props) {
  const store = await requireStore()
  const { category: slug } = await params
  const posts = await loadPosts(store.id)
  const categories = categoriesOf(posts)
  const category = categories.find((c) => c.slug === slug)
  if (!category) notFound()
  const view = pageOf(
    posts.filter((p) => p.categories.some((c) => c.slug === slug)),
    (await searchParams).page
  )
  if (!view) notFound()
  return {
    category,
    categories,
    view,
    path: categoryPath(slug),
    lede: `Articles and updates about ${category.name} from ${store.name}.`,
  }
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { category, view, path, lede } = await load(props)
  return {
    title:
      view.page === 1 ? category.name : `${category.name}, page ${view.page}`,
    description: lede,
    alternates: { canonical: pagePath(path, view.page) },
  }
}

export default async function BlogCategoryPage(props: Props) {
  const { category, categories, view, path, lede } = await load(props)
  return (
    <>
      <PageHeader title={category.name} tone="course" lede={lede} />
      <PostList path={path} view={view} categories={categories} />
    </>
  )
}
