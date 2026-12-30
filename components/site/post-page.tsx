import { ArrowLeft } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound, permanentRedirect } from "next/navigation"
import { JsonLd } from "@/components/site/json-ld"
import { PageHeader } from "@/components/site/page-header"
import { PostGrid } from "@/components/site/posts"
import { PROSE } from "@/components/site/prose"
import { ShareButton } from "@/components/site/share-button"
import { CONTAINER } from "@/components/site/shell"
import { DEFAULT_POST_TYPE, type PostType } from "@/lib/post-types"
import {
  allPostsPath,
  categoryPath,
  getPost,
  getPosts,
  postDate,
  postPath,
  tagPath,
  type PostSummary,
} from "@/lib/posts"
import { articleHtml } from "@/lib/rich-text"
import { requireStore } from "@/lib/store"
import { cn } from "@/lib/utils"

const MORE_POSTS = 3

// Newest first: those that share a category, then those of the same type, then the rest.
function morePosts(post: PostSummary, posts: PostSummary[]) {
  const slugs = new Set(post.categories.map((c) => c.slug))
  const others = posts.filter((p) => p.slug !== post.slug)
  const related = others.filter((p) =>
    p.categories.some((c) => slugs.has(c.slug))
  )
  const alike = others.filter((p) => p.type === post.type)
  return [...new Set([...related, ...alike, ...others])].slice(0, MORE_POSTS)
}

type Props = { type: PostType; slug: string }

async function load({ type, slug }: Props) {
  const store = await requireStore()
  const post = await getPost(store.id, slug)
  if (!post) notFound()
  // An address is only ever used by one post of a store, so this is the post under its former type.
  if (post.type !== type.slug) permanentRedirect(postPath(post))
  return { store, post }
}

export async function postMetadata(props: Props): Promise<Metadata> {
  const { store, post } = await load(props)
  const title = post.seoTitle || post.title
  const description = post.seoDescription || post.excerpt || undefined
  const image = post.coverUrl ?? store.avatarUrl
  return {
    title,
    description,
    keywords: post.tags.length ? post.tags : undefined,
    authors: [{ name: store.name }],
    alternates: { canonical: postPath(post) },
    openGraph: {
      type: "article",
      siteName: store.name,
      locale: "en_IN",
      url: postPath(post),
      title,
      description,
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt,
      images: image
        ? [
            {
              url: image,
              alt: (post.coverUrl && post.coverAlt) || undefined,
            },
          ]
        : undefined,
    },
    twitter: { card: post.coverUrl ? "summary_large_image" : "summary" },
  }
}

export async function PostPage(props: Props) {
  const { store, post } = await load(props)
  const url = `${store.origin}${postPath(post)}`
  const posts = await getPosts(store.id)
  const more = morePosts(post, posts)
  const academy = {
    "@type": "EducationalOrganization",
    name: store.name,
    url: store.origin,
    logo: store.avatarUrl ?? undefined,
  }

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": post.type === DEFAULT_POST_TYPE ? "BlogPosting" : "Article",
          headline: post.title,
          description: post.excerpt || undefined,
          image: post.coverUrl ?? undefined,
          datePublished: post.publishedAt,
          dateModified: post.updatedAt,
          articleSection: post.categories.length
            ? post.categories.map((c) => c.name)
            : undefined,
          keywords: post.tags.length ? post.tags : undefined,
          mainEntityOfPage: url,
          author: academy,
          publisher: academy,
        }}
      />
      <article>
        <PageHeader title={post.title} tone="course">
          <p className="mt-3 text-lg">
            By {store.name},{" "}
            <time dateTime={post.publishedAt}>
              {postDate(post.publishedAt)}
            </time>
          </p>
          {post.categories.length > 0 && (
            <ul aria-label="Categories" className="mt-4 flex flex-wrap gap-2">
              {post.categories.map((c) => (
                <li key={c.slug} className="min-w-0">
                  <Link
                    href={categoryPath(c.slug)}
                    className="inline-block rounded-md bg-card px-2.5 py-1 text-sm font-semibold wrap-anywhere text-primary outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/40"
                  >
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </PageHeader>
        <div className={cn(CONTAINER, "pt-8 [&>*]:max-w-3xl")}>
          {post.coverUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={post.coverUrl}
              alt={post.coverAlt}
              className="mb-8 h-auto w-full rounded-2xl"
            />
          )}
          <div
            className={PROSE}
            dangerouslySetInnerHTML={{ __html: articleHtml(post.content) }}
          />
          {post.tags.length > 0 && (
            <ul aria-label="Tags" className="mt-8 flex flex-wrap gap-2">
              {post.tags.map((tag) => (
                <li key={tag} className="min-w-0">
                  <Link
                    href={tagPath(tag)}
                    rel="nofollow"
                    className="inline-block rounded-md border bg-card px-2.5 py-1 text-sm font-medium wrap-anywhere outline-none hover:border-primary hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/40"
                  >
                    {tag}
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t pt-6">
            <Link
              href={posts.length ? allPostsPath(posts) : `/${post.type}`}
              className="inline-flex items-center gap-2 rounded-sm font-semibold text-primary outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/40"
            >
              <ArrowLeft className="size-4" aria-hidden />
              All posts
            </Link>
            <ShareButton
              url={url}
              title={post.title}
              what="this post"
              storeName={store.name}
            />
          </div>
        </div>
      </article>
      {more.length > 0 && (
        <section
          aria-labelledby="more-posts"
          className={cn(CONTAINER, "mt-14 flex flex-col gap-5")}
        >
          <h2
            id="more-posts"
            className="text-2xl font-bold tracking-[-0.01em] sm:text-[1.75rem]"
          >
            More to read
          </h2>
          <PostGrid posts={more} heading="h3" />
        </section>
      )}
    </>
  )
}
