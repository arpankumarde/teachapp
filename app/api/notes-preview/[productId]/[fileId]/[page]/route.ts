import { api, ApiError } from "@/lib/api"
import { getProfile, teacherTag } from "@/lib/catalog"
import { getStore } from "@/lib/store"

type Ctx = {
  params: Promise<{ productId: string; fileId: string; page: string }>
}

function refuse(status: number, error: string) {
  return Response.json(
    { error },
    { status, headers: { "Cache-Control": "no-store" } }
  )
}

// Sends the browser to the image of one free preview page. Testkart stops at the
// file's own preview limit. shop/preview-page is used rather than reader/page, whose
// limit on signed-out readers would count every visitor here as this one server.
// File 0 is the single PDF of notes saved before files were listed separately.
export async function GET(_request: Request, { params }: Ctx) {
  const { productId, fileId, page } = await params
  if (![productId, fileId, page].every((v) => /^\d{1,9}$/.test(v)))
    return refuse(400, "Invalid page")

  const store = await getStore()
  if (!store) return refuse(404, "Not found")
  try {
    const { products } = await getProfile(store.teacherSlug)
    if (!products.some((p) => p.id === Number(productId)))
      return refuse(404, "Not found")

    const query = new URLSearchParams({ productId, page })
    if (Number(fileId)) query.set("fileId", fileId)
    const { imageUrl } = await api<{ imageUrl: string }>(
      `shop/preview-page?${query}`,
      { revalidate: 3600, tags: [teacherTag(store.teacherSlug)] }
    )
    return new Response(null, {
      status: 302,
      headers: { Location: imageUrl, "Cache-Control": "private, max-age=600" },
    })
  } catch (e) {
    if (e instanceof ApiError && e.status < 500)
      return refuse(e.status, e.message)
    console.error(
      "[notes preview]",
      productId,
      e instanceof Error ? e.message : e
    )
    return refuse(502, "Could not load this page")
  }
}
