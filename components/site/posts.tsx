import { Newspaper } from "lucide-react"
import Link from "next/link"
import { DEFAULT_POST_LAYOUT, type PostLayout } from "@/lib/appearance"
import { findPostType } from "@/lib/post-types"
import { postDate, postPath, type PostSummary } from "@/lib/posts"
import { getStore } from "@/lib/store"
import { cn } from "@/lib/utils"

type Heading = "h2" | "h3"
type CardProps = { post: PostSummary; label: string | null; heading: Heading }

const CARD =
  "group h-full overflow-hidden rounded-2xl bg-card shadow-card transition-shadow outline-none hover:shadow-card-hover focus-visible:ring-3 focus-visible:ring-ring"

function Thumbnail({
  post,
  className,
}: {
  post: PostSummary
  className?: string
}) {
  const box = cn("aspect-video w-full shrink-0", className)
  return post.coverUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={post.coverUrl}
      alt={post.coverAlt}
      loading="lazy"
      className={cn(box, "object-cover")}
    />
  ) : (
    <span
      className={cn(
        box,
        "flex items-center justify-center bg-paper-course text-paper-course-ink"
      )}
    >
      <Newspaper className="size-8 sm:size-10" aria-hidden />
    </span>
  )
}

function Meta({ post, label }: Pick<CardProps, "post" | "label">) {
  return (
    <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[0.8125rem] font-medium text-muted-foreground">
      {label && (
        <span className="font-semibold wrap-anywhere text-foreground">
          {label}
        </span>
      )}
      <time dateTime={post.publishedAt}>{postDate(post.publishedAt)}</time>
    </span>
  )
}

const TITLE = "wrap-anywhere group-hover:text-primary group-hover:underline"
const EXCERPT = "leading-normal wrap-anywhere text-muted-foreground"

function PostRow({ post, label, heading: Heading }: CardProps) {
  return (
    <Link href={postPath(post)} className={cn(CARD, "flex items-start")}>
      <Thumbnail
        post={post}
        className="m-3 me-0 w-28 rounded-lg sm:m-4 sm:me-0 sm:w-60 sm:rounded-xl"
      />
      <span className="flex min-w-0 flex-1 flex-col gap-1.5 p-3 sm:gap-2 sm:p-4">
        <Meta post={post} label={label} />
        <Heading
          className={cn(
            TITLE,
            "line-clamp-3 text-base leading-snug font-semibold sm:line-clamp-2 sm:text-xl"
          )}
        >
          {post.title}
        </Heading>
        {post.excerpt && (
          <span
            className={cn(
              EXCERPT,
              "line-clamp-2 text-[0.9375rem] max-sm:hidden"
            )}
          >
            {post.excerpt}
          </span>
        )}
      </span>
    </Link>
  )
}

function PostCard({ post, label, heading: Heading }: CardProps) {
  return (
    <Link href={postPath(post)} className={cn(CARD, "flex flex-col")}>
      <Thumbnail post={post} />
      <span className="flex flex-1 flex-col gap-2 p-4">
        <Heading
          className={cn(
            TITLE,
            "line-clamp-3 text-[1.0625rem] leading-snug font-semibold"
          )}
        >
          {post.title}
        </Heading>
        <span className="mt-auto">
          <Meta post={post} label={label} />
        </span>
      </span>
    </Link>
  )
}

// wide: across both columns, with the picture beside the text.
function PostFeature({
  post,
  label,
  heading: Heading,
  wide,
}: CardProps & { wide: boolean }) {
  return (
    <Link
      href={postPath(post)}
      className={cn(CARD, "flex flex-col", wide && "md:flex-row")}
    >
      <Thumbnail
        post={post}
        className={wide ? "md:aspect-auto md:min-h-80 md:w-1/2" : undefined}
      />
      <span
        className={cn(
          "flex min-w-0 flex-1 flex-col gap-3 p-5 sm:p-6",
          wide && "md:justify-center md:p-9"
        )}
      >
        <Meta post={post} label={label} />
        <Heading
          className={cn(
            TITLE,
            "line-clamp-4 text-xl leading-tight font-bold text-pretty sm:text-2xl",
            wide && "md:text-[1.75rem]"
          )}
        >
          {post.title}
        </Heading>
        {post.excerpt && (
          <span className={cn(EXCERPT, "line-clamp-4 text-base sm:text-lg")}>
            {post.excerpt}
          </span>
        )}
        <span
          aria-hidden
          className="mt-auto pt-1 font-semibold text-primary md:mt-0"
        >
          Read more
        </span>
      </span>
    </Link>
  )
}

const GRIDS: Record<PostLayout, string> = {
  list: "flex flex-col gap-3 sm:gap-4",
  cards: "grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3",
  comfortable: "grid gap-6 md:grid-cols-2 md:gap-8",
}

// Posts in the layout the teacher chose.
export async function PostGrid({
  posts,
  heading,
}: {
  posts: PostSummary[]
  heading: Heading
}) {
  const store = await getStore()
  const layout = store?.appearance?.postLayout ?? DEFAULT_POST_LAYOUT
  const mixed = new Set(posts.map((p) => p.type)).size > 1
  return (
    <ul className={GRIDS[layout]}>
      {posts.map((post, n) => {
        const type = mixed ? findPostType(post.type, store?.postTypes) : null
        const card = {
          post,
          heading,
          label: post.categories[0]?.name ?? type?.label ?? null,
        }
        // An odd number of large cards would leave a gap, so the newest takes a full row.
        const wide = layout === "comfortable" && n === 0 && posts.length % 2 > 0
        return (
          <li
            key={post.slug}
            className={cn("min-w-0", wide && "md:col-span-2")}
          >
            {layout === "list" ? (
              <PostRow {...card} />
            ) : layout === "comfortable" ? (
              <PostFeature {...card} wide={wide} />
            ) : (
              <PostCard {...card} />
            )}
          </li>
        )
      })}
    </ul>
  )
}
