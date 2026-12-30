import { notFound, permanentRedirect } from "next/navigation"
import { allPostsPath, loadPosts } from "@/lib/posts"
import { requireStore } from "@/lib/store"

// Posts no longer have categories. Shared links to one open the list of posts.
export default async function OldCategoryPage() {
  const posts = await loadPosts((await requireStore()).id)
  if (!posts.length) notFound()
  permanentRedirect(allPostsPath(posts))
}
