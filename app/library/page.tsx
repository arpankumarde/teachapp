import { redirect } from "next/navigation"

// The library's old address, still linked from bookmarks.
export default function LibraryPage() {
  redirect("/learn")
}
