import { Newspaper } from "lucide-react"
import type { PostSummary } from "@/lib/posts"
import type { Kind } from "@/lib/product"
import { getStore } from "@/lib/store"
import { cn } from "@/lib/utils"
import { TONES } from "./tone"

const PAPERS: Kind[] = ["course", "bundle", "notes", "test", "live"]

// Always the same paper for a post, and mostly a different one from its neighbours.
function paperOf(slug: string) {
  let sum = 0
  for (const c of slug) sum = (sum * 31 + c.charCodeAt(0)) % 9973
  return TONES[PAPERS[sum % PAPERS.length]]
}

// Stands in for the picture of a post that has none: the store's name over the title, or only the
// store's mark where the title would be too small to read.
async function PlainCover({
  post,
  className,
}: {
  post: PostSummary
  className: string
}) {
  const store = await getStore()
  const { paper, ink } = paperOf(post.slug)
  const mark = (size: string) =>
    store?.avatarUrl ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={store.avatarUrl}
        alt=""
        loading="lazy"
        className={cn("shrink-0 rounded-full object-cover", size)}
      />
    ) : (
      <Newspaper className={cn("shrink-0", size)} />
    )
  return (
    <span
      aria-hidden
      className={cn("@container block overflow-hidden", paper, ink, className)}
    >
      <span className="flex h-full items-center justify-center @min-[9rem]:hidden">
        {mark("size-7")}
      </span>
      <span className="hidden h-full flex-col justify-between gap-1 p-[6cqw] @min-[9rem]:flex">
        <span className="flex min-w-0 items-center gap-[2.5cqw] text-[max(0.625rem,4cqw)] leading-tight font-semibold">
          {mark("size-[9cqw]")}
          <span className="truncate">{store?.name}</span>
        </span>
        <span className="line-clamp-3 font-heading text-[max(0.75rem,7cqw)] leading-[1.2] font-extrabold tracking-[-0.01em] wrap-anywhere text-foreground">
          {post.title}
        </span>
      </span>
    </span>
  )
}

export function PostCover({
  post,
  className,
}: {
  post: PostSummary
  className?: string
}) {
  // The shape of a link preview, which covers are made for: a wider crop cuts the words on them.
  const box = cn("aspect-[1.91/1] w-full shrink-0", className)
  return post.coverUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={post.coverUrl}
      alt={post.coverAlt}
      loading="lazy"
      className={cn(box, "object-cover")}
    />
  ) : (
    <PlainCover post={post} className={box} />
  )
}
