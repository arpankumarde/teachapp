import { Newspaper } from "lucide-react"
import Link from "next/link"
import { postDate, postPath, type PostSummary } from "@/lib/posts"

function PostCard({
  post,
  heading: Heading,
}: {
  post: PostSummary
  heading: "h2" | "h3"
}) {
  return (
    <Link
      href={postPath(post.slug)}
      className="group flex h-full flex-col overflow-hidden rounded-2xl bg-card shadow-card transition-shadow outline-none hover:shadow-card-hover focus-visible:ring-3 focus-visible:ring-ring"
    >
      {post.coverUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={post.coverUrl}
          alt=""
          loading="lazy"
          className="aspect-video w-full object-cover"
        />
      ) : (
        <span className="flex aspect-video w-full items-center justify-center bg-paper-course text-paper-course-ink">
          <Newspaper className="size-10" aria-hidden />
        </span>
      )}
      <span className="flex flex-1 flex-col gap-2 p-4">
        <time
          dateTime={post.publishedAt}
          className="text-[0.8125rem] font-medium text-muted-foreground"
        >
          {postDate(post.publishedAt)}
        </time>
        <Heading className="line-clamp-3 text-lg leading-tight font-semibold wrap-anywhere group-hover:text-primary group-hover:underline">
          {post.title}
        </Heading>
        {post.excerpt && (
          <span className="line-clamp-3 text-[0.9375rem] leading-normal wrap-anywhere text-muted-foreground">
            {post.excerpt}
          </span>
        )}
      </span>
    </Link>
  )
}

export function PostGrid({
  posts,
  heading,
}: {
  posts: PostSummary[]
  heading: "h2" | "h3"
}) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
      {posts.map((post) => (
        <li key={post.slug} className="min-w-0">
          <PostCard post={post} heading={heading} />
        </li>
      ))}
    </ul>
  )
}
