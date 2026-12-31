import Link from "next/link"
import { DEFAULT_POST_LAYOUT, type PostLayout } from "@/lib/appearance"
import { findPostType } from "@/lib/post-types"
import { postDate, postPath, type PostSummary } from "@/lib/posts"
import { getStore } from "@/lib/store"
import { cn } from "@/lib/utils"
import { PostCover } from "./post-cover"

type Heading = "h2" | "h3"
type CardProps = { post: PostSummary; label: string | null; heading: Heading }

const CARD =
  "group h-full overflow-hidden rounded-2xl bg-card shadow-card transition-shadow outline-none hover:shadow-card-hover focus-visible:ring-3 focus-visible:ring-ring"

function Meta({ post, label }: Pick<CardProps, "post" | "label">) {
  return (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-medium text-muted-foreground sm:text-[0.8125rem]">
      {label && (
        <span className="font-semibold wrap-anywhere text-foreground">
          {label}
        </span>
      )}
      <time dateTime={post.publishedAt}>
        {postDate(post.publishedAt, "short")}
      </time>
    </span>
  )
}

const TITLE = "wrap-anywhere group-hover:text-primary group-hover:underline"
const EXCERPT = "leading-normal wrap-anywhere text-muted-foreground"

function PostRow({ post, label, heading: Heading }: CardProps) {
  return (
    <Link
      href={postPath(post)}
      className={cn(CARD, "flex items-center gap-3 p-2.5 sm:gap-4 sm:p-3")}
    >
      <PostCover
        post={post}
        className="w-28 rounded-sm sm:w-44 sm:rounded-lg"
      />
      <span className="flex min-w-0 flex-1 flex-col gap-1 sm:gap-1.5 sm:py-0.5">
        <Meta post={post} label={label} />
        <Heading
          className={cn(
            TITLE,
            "line-clamp-3 text-[0.9375rem] leading-snug font-semibold sm:line-clamp-2 sm:text-[1.0625rem]"
          )}
        >
          {post.title}
        </Heading>
        {post.excerpt && (
          <span className={cn(EXCERPT, "line-clamp-2 text-sm max-sm:hidden")}>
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
      <PostCover post={post} />
      <span className="flex flex-1 flex-col gap-2 p-4">
        <Heading
          className={cn(
            TITLE,
            "line-clamp-3 text-base leading-snug font-semibold"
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

// No picture, so the title and the date share a line where there is room.
function PostLine({ post, label, heading: Heading }: CardProps) {
  return (
    <Link
      href={postPath(post)}
      className="group flex flex-col gap-1 px-4 py-3.5 transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset sm:flex-row sm:items-baseline sm:justify-between sm:gap-6 sm:px-5"
    >
      <Heading
        className={cn(
          TITLE,
          "line-clamp-3 min-w-0 text-base leading-snug font-semibold"
        )}
      >
        {post.title}
      </Heading>
      <span className="sm:max-w-1/2 sm:shrink-0">
        <Meta post={post} label={label} />
      </span>
    </Link>
  )
}

const GRIDS: Record<PostLayout, string> = {
  list: "flex flex-col gap-3",
  cards: "grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3",
  simple:
    "flex flex-col divide-y divide-border overflow-hidden rounded-2xl bg-card shadow-card",
}

// Posts in the layout the teacher chose, unless the place only suits one.
export async function PostGrid({
  posts,
  heading,
  layout: fixed,
  narrow = false,
}: {
  posts: PostSummary[]
  heading: Heading
  layout?: PostLayout
  // Next to a sidebar, where three cards do not fit in a row.
  narrow?: boolean
}) {
  const store = await getStore()
  const layout = fixed ?? store?.appearance?.postLayout ?? DEFAULT_POST_LAYOUT
  const mixed = new Set(posts.map((p) => p.type)).size > 1
  return (
    <ul
      className={cn(
        GRIDS[layout],
        narrow && layout === "cards" && "lg:grid-cols-2"
      )}
    >
      {posts.map((post) => {
        const type = mixed ? findPostType(post.type, store?.postTypes) : null
        const card = {
          post,
          heading,
          label: type?.label ?? null,
        }
        return (
          <li key={post.slug} className="min-w-0">
            {layout === "list" ? (
              <PostRow {...card} />
            ) : layout === "simple" ? (
              <PostLine {...card} />
            ) : (
              <PostCard {...card} />
            )}
          </li>
        )
      })}
    </ul>
  )
}
