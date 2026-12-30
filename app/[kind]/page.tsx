import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Catalogue } from "@/components/site/catalogue"
import { PageHeader } from "@/components/site/page-header"
import {
  PostListingPage,
  postListingMetadata,
  type PostListing,
} from "@/components/site/post-type-page"
import { CONTAINER } from "@/components/site/shell"
import { DEFAULT_APPEARANCE, isAlwaysShown } from "@/lib/appearance"
import { getStoreProfile, itemsOf, sectionByPath } from "@/lib/catalog"
import { readPage } from "@/lib/paging"
import { findPostType } from "@/lib/post-types"
import { requireStore } from "@/lib/store"
import { cn } from "@/lib/utils"

// Listing pages: /courses, /test-series, /live-tests, /study-notes, /bundles, and one for each type of
// post, such as /blog or /exam-news. The segment shares its name with /[kind]/[slug], where it holds the
// item kind or the post type.
type Params = PageProps<"/[kind]">["params"]

async function postListing(params: Params): Promise<PostListing | null> {
  const { kind } = await params
  if (sectionByPath(kind)) return null
  const type = findPostType(kind, (await requireStore()).postTypes)
  return (
    type && {
      id: `type:${type.slug}`,
      path: `/${type.slug}`,
      title: type.label,
      matches: (post) => post.type === type.slug,
    }
  )
}

async function load(params: Params) {
  const section = sectionByPath((await params).kind)
  if (!section) notFound()
  const profile = await getStoreProfile()
  return { section, profile, items: itemsOf(profile, section.kind) }
}

export async function generateMetadata({
  params,
  searchParams,
}: PageProps<"/[kind]">): Promise<Metadata> {
  const posts = await postListing(params)
  if (posts) return postListingMetadata(posts, searchParams)
  const { section, profile, items } = await load(params)
  const { page: raw, exam } = await searchParams
  // Pages of one exam are a cut of the full list, so they point to its start.
  const page = exam ? 1 : readPage(raw, items.length)
  return {
    title: page === 1 ? section.label : `${section.label}, page ${page}`,
    description: `${section.label} by ${profile.store.name}. ${section.blurb}`,
    alternates: {
      canonical: `/${section.path}${page === 1 ? "" : `?page=${page}`}`,
    },
  }
}

export default async function SectionPage({
  params,
  searchParams,
}: PageProps<"/[kind]">) {
  const posts = await postListing(params)
  if (posts)
    return <PostListingPage listing={posts} searchParams={searchParams} />

  const { section, profile, items } = await load(params)
  const { exam } = await searchParams
  const appearance = profile.store.appearance ?? DEFAULT_APPEARANCE
  if (!items.length && !isAlwaysShown(appearance, section.path)) notFound()

  return (
    <>
      <PageHeader
        compact
        title={section.label}
        tone={section.kind}
        lede={section.blurb}
      />
      <div className={cn(CONTAINER, "pt-4")}>
        {items.length ? (
          <Catalogue
            key={String(exam ?? "")}
            shelves={[
              {
                kind: section.kind,
                label: section.label,
                path: section.path,
                items,
              },
            ]}
            sortable
            initialExam={typeof exam === "string" ? exam : null}
          />
        ) : (
          <p className="pt-4 text-lg text-muted-foreground">
            Nothing here yet. Please check back soon.
          </p>
        )}
      </div>
    </>
  )
}
