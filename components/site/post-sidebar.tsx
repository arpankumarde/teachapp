import Link from "next/link"
import type { ReactNode } from "react"
import { imageOf } from "@/components/site/product"
import { SectionIcon } from "@/components/site/section-icon"
import { buttonVariants } from "@/components/ui/button"
import { getProfile, SECTIONS, type Profile } from "@/lib/catalog"
import { postDate, postPath, tagPath, type PostSummary } from "@/lib/posts"
import {
  effectivePrice,
  factsOf,
  listPrice,
  rupees,
  savingPercent,
  type Item,
  type Kind,
} from "@/lib/product"
import { productsFor } from "@/lib/related"
import { requireStore } from "@/lib/store"
import { cn } from "@/lib/utils"
import { PostCover } from "./post-cover"
import { TONES } from "./tone"

const MAX_TAGS = 12

const ROW =
  "group flex items-start gap-3 rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
const ROW_TITLE =
  "line-clamp-3 text-sm leading-snug font-semibold wrap-anywhere group-hover:text-primary group-hover:underline"

// Posts with a sidebar next to them, or below them on small screens.
export function PostColumns({
  sidebar,
  className,
  children,
}: {
  sidebar: ReactNode
  className?: string
  children: ReactNode
}) {
  return (
    <div
      className={cn(
        "grid grid-cols-[minmax(0,1fr)] gap-x-8 gap-y-10 lg:grid-cols-[minmax(0,1fr)_18rem]",
        className
      )}
    >
      <div className="flex min-w-0 flex-col gap-5 sm:gap-6">{children}</div>
      <aside className="flex min-w-0 flex-col gap-5">{sidebar}</aside>
    </div>
  )
}

// The end of a sidebar, which stays on screen while the longer column next to it scrolls.
export function StickyCards({
  className,
  children,
}: {
  className?: string
  children: ReactNode
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-5 lg:sticky lg:top-[calc(5.75rem+var(--headline))]",
        className
      )}
    >
      {children}
    </div>
  )
}

export function SideCard({
  id,
  title,
  className,
  children,
}: {
  id: string
  title: string
  className?: string
  children: ReactNode
}) {
  return (
    <section
      aria-labelledby={id}
      className={cn(
        "flex flex-col gap-3 rounded-2xl bg-card p-4 shadow-card",
        className
      )}
    >
      <h2 id={id} className="text-base leading-tight font-bold">
        {title}
      </h2>
      {children}
    </section>
  )
}

export function LatestPostsCard({ posts }: { posts: PostSummary[] }) {
  if (!posts.length) return null
  return (
    <SideCard id="side-latest" title="Latest posts">
      <ul className="-mb-3 flex flex-col divide-y border-t">
        {posts.map((post) => (
          <li key={post.slug} className="py-3">
            <Link
              href={postPath(post)}
              title={post.title}
              className={cn(ROW, "items-center")}
            >
              <PostCover post={post} className="w-20 rounded-sm" />
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className={cn(ROW_TITLE, "line-clamp-2")}>
                  {post.title}
                </span>
                <time
                  dateTime={post.publishedAt}
                  className="text-xs text-muted-foreground"
                >
                  {postDate(post.publishedAt, "short")}
                </time>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </SideCard>
  )
}

// Products are an extra here, so posts still open when the catalogue cannot be read.
async function readProfile(teacherSlug: string): Promise<Profile | null> {
  try {
    return await getProfile(teacherSlug)
  } catch (e) {
    console.error("[post sidebar]", e instanceof Error ? e.message : e)
    return null
  }
}

// The product's own picture, or how much is in it, such as "41 tests".
function ProductCover({ item, kind }: { item: Item; kind: Kind }) {
  const box = "aspect-video w-20 shrink-0 rounded-sm"
  const image = imageOf(item)
  if (image)
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={image}
        alt=""
        loading="lazy"
        className={cn(box, "border object-cover")}
      />
    )
  const { paper, ink } = TONES[kind]
  const size = factsOf(item)[0]?.value.match(/^([\d,]+) (.+)$/)
  return (
    <span
      className={cn(
        box,
        "flex flex-col items-center justify-center leading-none",
        paper,
        ink
      )}
    >
      {size ? (
        <>
          <span className="font-heading text-lg leading-none font-extrabold tabular-nums">
            {size[1]}
          </span>{" "}
          <span className="mt-0.5 text-[0.6875rem] font-semibold">
            {size[2]}
          </span>
        </>
      ) : (
        <SectionIcon kind={kind} />
      )}
    </span>
  )
}

// What the store sells, closest to the text first.
export async function ProductsCard({
  text,
  count,
}: {
  text: string
  count: number
}) {
  const profile = await readProfile((await requireStore()).teacherSlug)
  const picks = profile ? productsFor(profile, text, count) : []
  if (!picks.length) return null
  const kinds = new Set(picks.map((p) => p.kind))
  const section =
    kinds.size === 1 ? SECTIONS.find((s) => s.kind === picks[0].kind) : null
  return (
    <SideCard id="side-products" title={section?.label ?? "Start preparing"}>
      <ul className="flex flex-col divide-y border-y">
        {picks.map(({ item, kind }) => {
          const saving = savingPercent(item)
          return (
            <li key={`${kind}-${item.id}`} className="py-3">
              <Link
                href={`/${kind}/${item.slug}`}
                title={item.title}
                className={cn(ROW, "items-center")}
              >
                <ProductCover item={item} kind={kind} />
                <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <span className={cn(ROW_TITLE, "line-clamp-2")}>
                    {item.title}
                  </span>
                  <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm leading-none">
                    <span className="font-bold tabular-nums">
                      {rupees(effectivePrice(item))}
                    </span>
                    {saving > 0 && (
                      <>
                        <s className="text-xs text-muted-foreground tabular-nums">
                          {rupees(listPrice(item))}
                        </s>
                        <span className="rounded-full bg-saving px-1.5 py-1 text-[0.6875rem] font-bold text-saving-foreground">
                          {saving}% off
                        </span>
                      </>
                    )}
                  </span>
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
      <Link
        href={section ? `/${section.path}` : "/shop"}
        className={cn(buttonVariants({ variant: "outline" }), "w-full")}
      >
        {section ? `View all ${section.label.toLowerCase()}` : "View all"}
      </Link>
    </SideCard>
  )
}

// The most used tags, whatever their capitals.
function topTags(posts: PostSummary[]) {
  const tags = new Map<string, { tag: string; uses: number }>()
  for (const tag of posts.flatMap((p) => p.tags)) {
    const seen = tags.get(tag.toLowerCase())
    if (seen) seen.uses++
    else tags.set(tag.toLowerCase(), { tag, uses: 1 })
  }
  return [...tags.values()]
    .sort((a, b) => b.uses - a.uses)
    .slice(0, MAX_TAGS)
    .map((t) => t.tag)
}

export function TagLinks({ tags, path }: { tags: string[]; path?: string }) {
  return (
    <ul aria-label="Tags" className="flex flex-wrap gap-2">
      {tags.map((tag) => (
        <li key={tag} className="min-w-0">
          <Link
            href={tagPath(tag)}
            rel="nofollow"
            aria-current={tagPath(tag) === path ? "page" : undefined}
            className="inline-block rounded-md border bg-card px-2 py-1 text-[0.8125rem] font-medium wrap-anywhere outline-none hover:border-primary hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/40 aria-[current=page]:border-primary aria-[current=page]:text-primary"
          >
            {tag}
          </Link>
        </li>
      ))}
    </ul>
  )
}

export function TagsCard({
  posts,
  path,
}: {
  posts: PostSummary[]
  path: string
}) {
  const tags = topTags(posts)
  if (!tags.length) return null
  return (
    <SideCard id="side-tags" title="Popular tags">
      <TagLinks tags={tags} path={path} />
    </SideCard>
  )
}
