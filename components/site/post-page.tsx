import { ArrowLeft, ChevronDown, ChevronRight } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound, permanentRedirect } from "next/navigation"
import { JsonLd } from "@/components/site/json-ld"
import { PostContents } from "@/components/site/post-contents"
import {
  LatestPostsCard,
  PostColumns,
  ProductsCard,
  SideCard,
  StickyCards,
  TagLinks,
} from "@/components/site/post-sidebar"
import { PostGrid } from "@/components/site/posts"
import { PROSE, TABLES } from "@/components/site/prose"
import { ShareButton } from "@/components/site/share-button"
import { CONTAINER } from "@/components/site/shell"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { DEFAULT_POST_TYPE, type PostType } from "@/lib/post-types"
import {
  allPostsPath,
  getPost,
  getPosts,
  postDate,
  postPath,
  type PostSummary,
} from "@/lib/posts"
import { restorePasted } from "@/lib/pasted-text"
import {
  articleHtml,
  readingMinutes,
  scrollTables,
  sectionLabel,
  withSections,
} from "@/lib/rich-text"
import { requireStore } from "@/lib/store"
import { cn } from "@/lib/utils"

const MORE_POSTS = 3

const LATEST_POSTS = 3

// Newest first: those of the same type, then the rest.
function morePosts(post: PostSummary, posts: PostSummary[]) {
  const others = posts.filter((p) => p.slug !== post.slug)
  const alike = others.filter((p) => p.type === post.type)
  return [...new Set([...alike, ...others])].slice(0, MORE_POSTS)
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
  const latest = posts
    .filter((p) => p.slug !== post.slug)
    .slice(0, LATEST_POSTS)
  // Those already among the latest are not repeated.
  const more = morePosts(
    post,
    posts.filter((p) => !latest.includes(p))
  )
  const { html, sections } = withSections(
    scrollTables(restorePasted(articleHtml(post.content)))
  )
  const contents = sections.map(({ id, text }) => ({
    id,
    text: sectionLabel(text, post.title),
  }))
  const about = [post.title, ...post.tags].join(" ")
  const crumbs = [
    { href: "/", label: "Home" },
    { href: `/${post.type}`, label: props.type.label },
  ]
  const share = {
    url,
    title: post.title,
    what: "this post",
    storeName: store.name,
  }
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
          keywords: post.tags.length ? post.tags : undefined,
          mainEntityOfPage: url,
          author: academy,
          publisher: academy,
        }}
      />
      <PostColumns
        className={cn(CONTAINER, "pt-3 sm:pt-6")}
        sidebar={
          <>
            <LatestPostsCard posts={latest} />
            <StickyCards className="lg:max-h-[calc(100dvh-7.25rem-var(--headline))]">
              {sections.length > 0 && (
                <SideCard
                  id="contents"
                  title="In this post"
                  className="min-h-48 max-lg:hidden"
                >
                  <PostContents
                    sections={contents}
                    className="min-h-0 [scrollbar-width:none] overflow-y-auto [mask-image:linear-gradient(to_bottom,black_calc(100%-1.75rem),transparent)] pb-5"
                  />
                </SideCard>
              )}
              <ProductsCard text={about} count={2} />
            </StickyCards>
          </>
        }
      >
        <article>
          <header className="flex flex-col gap-1.5 sm:gap-3">
            <nav aria-label="Breadcrumb">
              <ol className="flex flex-wrap items-center gap-1.5 text-[0.8125rem] text-muted-foreground sm:text-sm">
                {crumbs.map(({ href, label }, n) => (
                  <li key={href} className="flex min-w-0 items-center gap-1.5">
                    {n > 0 && (
                      <ChevronRight className="size-3.5 shrink-0" aria-hidden />
                    )}
                    <Link
                      href={href}
                      className="rounded-sm font-medium wrap-anywhere outline-none hover:text-primary hover:underline focus-visible:ring-3 focus-visible:ring-ring/40"
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ol>
            </nav>
            <h1 className="text-[clamp(1.375rem,3vw,2.125rem)] leading-[1.2] font-extrabold tracking-[-0.02em] text-pretty wrap-anywhere">
              {post.title}
            </h1>
            <div className="flex items-center justify-between gap-4 sm:border-y sm:py-2.5">
              {/* On phones the bar above already shows the name and the logo. */}
              <div className="flex min-w-0 items-center gap-3">
                <Avatar className="size-9 bg-background max-sm:hidden">
                  {store.avatarUrl && (
                    <AvatarImage src={store.avatarUrl} alt="" />
                  )}
                  <AvatarFallback className="bg-primary font-semibold text-primary-foreground">
                    {store.name.slice(0, 1)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 leading-snug">
                  <p className="text-[0.9375rem] font-semibold wrap-anywhere max-sm:hidden">
                    {store.name}
                  </p>
                  <p className="flex flex-wrap gap-x-3 text-[0.8125rem] text-muted-foreground">
                    <time dateTime={post.publishedAt}>
                      {postDate(post.publishedAt, "short")}
                    </time>
                    <span>{readingMinutes(html)} min read</span>
                  </p>
                </div>
              </div>
              <ShareButton {...share} compact />
            </div>
          </header>
          {post.coverUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={post.coverUrl}
              alt={post.coverAlt}
              className="mt-2.5 h-auto w-full rounded-xl border sm:mt-5 sm:rounded-2xl"
            />
          )}
          {sections.length > 0 && (
            <details className="group mt-3 rounded-xl border bg-card sm:mt-5 lg:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-xl px-4 py-2.5 font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/40 [&::-webkit-details-marker]:hidden">
                In this post
                <ChevronDown
                  className="size-5 shrink-0 group-open:rotate-180"
                  aria-hidden
                />
              </summary>
              <PostContents sections={contents} className="px-4 pb-4" />
            </details>
          )}
          <div
            className={cn(
              PROSE,
              TABLES,
              "mt-4 text-base sm:mt-6 sm:text-[1.0625rem] [&_[id^=section-]]:scroll-mt-20 sm:[&_[id^=section-]]:scroll-mt-24 [&_h2]:mt-8 [&_h2]:text-xl sm:[&_h2]:text-[1.375rem] [&_h3]:mt-6 [&_h3]:text-lg [&_ol]:ps-8"
            )}
            dangerouslySetInnerHTML={{ __html: html }}
          />
          {post.tags.length > 0 && (
            <div className="mt-8">
              <TagLinks tags={post.tags} />
            </div>
          )}
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t pt-6">
            <Link
              href={posts.length ? allPostsPath(posts) : `/${post.type}`}
              className="inline-flex items-center gap-2 rounded-sm font-semibold text-primary outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/40"
            >
              <ArrowLeft className="size-4" aria-hidden />
              All posts
            </Link>
            <ShareButton {...share} />
          </div>
        </article>
      </PostColumns>
      {more.length > 0 && (
        <section
          aria-labelledby="more-posts"
          className={cn(CONTAINER, "mt-10 flex flex-col gap-4 sm:mt-12")}
        >
          <h2
            id="more-posts"
            className="text-xl font-bold tracking-[-0.01em] sm:text-2xl"
          >
            More to read
          </h2>
          <PostGrid posts={more} heading="h3" layout="cards" />
        </section>
      )}
    </>
  )
}
