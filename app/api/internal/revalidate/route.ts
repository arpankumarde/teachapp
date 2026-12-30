import { revalidateTag } from "next/cache"
import { teacherTag } from "@/lib/catalog"
import { forgetCatalog } from "@/lib/catalog-cache"
import { forgetEvents } from "@/lib/events"
import { isCustomDomain, storeNameProblem } from "@/lib/hosts"
import { forgetPages } from "@/lib/policies"
import { forgetPosts } from "@/lib/posts"
import { forgetRedirects } from "@/lib/redirects"
import { readSignedCall } from "@/lib/signed-call"
import { forgetDomains, forgetHandles } from "@/lib/store-resolve"

// Called by Testkart after a store or its catalogue changes, signed (lib/signed-call.ts).
// Body: { handles?: string[], domains?: string[], teacherSlug?: string, storeId?: number,
// parts?: ("posts" | "pages" | "events" | "redirects")[] }. Only what is named is forgotten: handles
// and domains hold the store's own settings, its layout, menu and footer included, and parts narrows
// storeId to the content that changed. Without parts all of that store's content is forgotten.

const FORGET = {
  events: forgetEvents,
  pages: forgetPages,
  posts: forgetPosts,
  redirects: forgetRedirects,
}

type Part = keyof typeof FORGET
const PARTS = Object.keys(FORGET) as Part[]

export async function POST(request: Request) {
  const call = await readSignedCall(request)
  if ("refusal" in call) return call.refusal
  const { input } = call

  const handles = Array.isArray(input.handles)
    ? input.handles.filter(
        (h): h is string => typeof h === "string" && !storeNameProblem(h)
      )
    : []
  await forgetHandles(handles)

  const domains = Array.isArray(input.domains)
    ? input.domains.filter(
        (d): d is string => typeof d === "string" && isCustomDomain(d)
      )
    : []
  await forgetDomains(domains)

  if (Number.isInteger(input.storeId) && (input.storeId as number) > 0) {
    const storeId = input.storeId as number
    const { parts } = input
    const named = Array.isArray(parts)
      ? PARTS.filter((part) => parts.includes(part))
      : PARTS
    await Promise.all(named.map((part) => FORGET[part](storeId)))
  }

  if (typeof input.teacherSlug === "string" && input.teacherSlug) {
    await forgetCatalog(input.teacherSlug)
    revalidateTag(teacherTag(input.teacherSlug), { expire: 0 })
  }

  return Response.json({ ok: true, handles: handles.length })
}
