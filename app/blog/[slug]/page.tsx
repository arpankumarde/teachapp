import { ArrowLeft } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { JsonLd } from "@/components/site/json-ld"
import { PageHeader } from "@/components/site/page-header"
import { PostGrid } from "@/components/site/posts"
import { ShareButton } from "@/components/site/share-button"
import { CONTAINER } from "@/components/site/shell"
import {
  categoryPath,
  getPost,
  getPosts,
  postDate,
  postPath,
  type PostSummary,
} from "@/lib/posts"
import { articleHtml } from "@/lib/rich-text"
import { requireStore } from "@/lib/store"
import { cn } from "@/lib/utils"

const MORE_POSTS = 3

const PROSE =
  "text-[1.0625rem] leading-relaxed wrap-anywhere sm:text-lg sm:leading-relaxed [&_a]:font-medium [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-4 [&_blockquote]:my-6 [&_blockquote]:rounded-xl [&_blockquote]:bg-tint [&_blockquote]:px-5 [&_blockquote]:py-4 [&_blockquote>:last-child]:mb-0 [&_h2]:mt-10 [&_h2]:mb-3 [&_h2]:text-2xl [&_h2]:leading-snug [&_h2]:font-bold [&_h3]:mt-8 [&_h3]:mb-2 [&_h3]:text-xl [&_h3]:leading-snug [&_h3]:font-semibold [&_img]:my-6 [&_img]:h-auto [&_img]:max-w-full [&_img]:rounded-xl [&_li]:mb-1.5 [&_li>p]:mb-0 [&_ol]:mb-4 [&_ol]:list-decimal [&_ol]:ps-6 [&_p]:mb-4 [&_strong]:font-semibold [&_ul]:mb-4 [&_ul]:list-disc [&_ul]:ps-6 [&>:first-child]:mt-0"

// Newest first, those that share a category before the rest.
function morePosts(post: PostSummary, posts: PostSummary[]) {
  const slugs = new Set(post.categories.map((c) => c.slug))
  const others = posts.filter((p) => p.slug !== post.slug)
  const related = others.filter((p) =>
    p.categories.some((c) => slugs.has(c.slug))
  )
  return [...new Set([...related, ...others])].slice(0, MORE_POSTS)
}

async function load(params: PageProps<"/blog/[slug]">["params"]) {
  const store = await requireStore()
  const post = await getPost(store.id, (await params).slug)
  if (!post) notFound()
  return { store, post }
}

export async function generateMetadata({
  params,
}: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const { store, post } = await load(params)
  const description = post.excerpt || undefined
  const image = post.coverUrl ?? store.avatarUrl
  return {
    title: post.title,
    description,
    authors: [{ name: store.name }],
    alternates: { canonical: postPath(post.slug) },
    openGraph: {
      type: "article",
      siteName: store.name,
      locale: "en_IN",
      url: postPath(post.slug),
      title: post.title,
      description,
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt,
      images: image ? [{ url: image }] : undefined,
    },
    twitter: { card: post.coverUrl ? "summary_large_image" : "summary" },
  }
}

export default async function PostPage({ params }: PageProps<"/blog/[slug]">) {
  const { store, post } = await load(params)
  const url = `${store.origin}${postPath(post.slug)}`
  const more = morePosts(post, await getPosts(store.id))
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
          "@type": "BlogPosting",
          headline: post.title,
          description: post.excerpt || undefined,
          image: post.coverUrl ?? undefined,
          datePublished: post.publishedAt,
          dateModified: post.updatedAt,
          articleSection: post.categories.length
            ? post.categories.map((c) => c.name)
            : undefined,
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
              alt=""
              className="mb-8 h-auto w-full rounded-2xl"
            />
          )}
          <div
            className={PROSE}
            dangerouslySetInnerHTML={{ __html: articleHtml(post.content) }}
          />
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t pt-6">
            <Link
              href="/blog"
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
            More from the blog
          </h2>
          <PostGrid posts={more} heading="h3" />
        </section>
      )}
    </>
  )
}
