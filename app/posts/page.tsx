import type { Metadata } from "next"
import {
  PostListingPage,
  postListingMetadata,
  type PostListing,
} from "@/components/site/post-type-page"

const LISTING: PostListing = {
  id: "posts",
  path: "/posts",
  title: "All posts",
  matches: () => true,
}

export async function generateMetadata({
  searchParams,
}: PageProps<"/posts">): Promise<Metadata> {
  return postListingMetadata(LISTING, searchParams)
}

export default async function AllPostsPage({
  searchParams,
}: PageProps<"/posts">) {
  return <PostListingPage listing={LISTING} searchParams={searchParams} />
}
