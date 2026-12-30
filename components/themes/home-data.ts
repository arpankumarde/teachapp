import type { LucideIcon } from "lucide-react"
import type { Slide } from "@/components/site/banners"
import type { Tone } from "@/components/site/tone"
import { DEFAULT_POST_TYPE } from "@/lib/post-types"
import type { PostSummary } from "@/lib/posts"
import type { Item, Kind, Shelf } from "@/lib/product"
import type { StoreReview } from "@/lib/reviews"
import type { SocialLink } from "@/lib/social-links"
import type { StoreContext } from "@/lib/store"

export function postsHeading(posts: PostSummary[]) {
  return posts.every((p) => p.type === DEFAULT_POST_TYPE)
    ? "From the blog"
    : "Latest posts"
}

// Everything a theme's home page can show. app/page.tsx loads it once for all themes.
export type HomeData = {
  store: StoreContext
  teacherName: string
  shelves: Shelf[]
  index: { kind: Tone; href: string; label: string; count: number }[]
  // Empty when nothing is free, or when everything is.
  freePicks: { item: Item; kind: Kind }[]
  freeCount: number
  trust: { icon: LucideIcon; text: string }[]
  // A few headline numbers, each a large value over what it counts.
  stats: { value: string; label: string; star?: boolean }[]
  subjects: string[]
  intro: string
  socials: SocialLink[]
  follow: { signedIn: boolean; following: boolean; followers: number }
  // The teacher's banners, or product artwork when they have none.
  slides: Slide[]
  // The lowest trial price of a 1:1 class, when the store offers them.
  live: number | null
  quotes: StoreReview[]
  posts: PostSummary[]
}
