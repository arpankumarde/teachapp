import { NextResponse, type NextRequest } from "next/server"
import { classifyHost, LANDING_URL, normaliseHost } from "@/lib/hosts"
import { resolveHandle } from "@/lib/store-resolve"

const PLAIN_PAGE: Record<number, { title: string; body: string; link: boolean }> = {
  404: {
    title: "No store here",
    body: "There is no store at this address. Check the spelling, or ask the teacher for their store link.",
    link: true,
  },
  410: {
    title: "This store is not available",
    body: "This store cannot be opened right now.",
    link: false,
  },
  503: {
    title: "Temporarily unavailable",
    body: "This store cannot be reached at the moment. Please try again in a few minutes.",
    link: false,
  },
}

function plainPage(kind: 404 | 410 | 503) {
  const page = PLAIN_PAGE[kind]
  const link = page.link
    ? `<p><a href="${LANDING_URL}">Go to TeachApp</a></p>`
    : ""
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${page.title}</title><style>body{margin:0;font:17px/1.6 system-ui,sans-serif;color:#1a2420;background:#fff}main{max-width:32rem;margin:0 auto;padding:18vh 1.5rem 3rem}h1{font-size:1.75rem;line-height:1.2;margin:0 0 .75rem}p{margin:0 0 1rem;color:#3d4a44}a{color:#1f5c47;font-weight:600}</style></head><body><main><h1>${page.title}</h1><p>${page.body}</p>${link}</main></body></html>`
  return new NextResponse(html, {
    // A wholly suspended account answers 404 like an unknown name (PLAN.md section 4).
    status: kind === 410 ? 404 : kind,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      ...(kind === 503 ? { "Retry-After": "120" } : {}),
    },
  })
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl
  if (pathname === "/healthz" || pathname.startsWith("/api/internal/")) {
    return NextResponse.next()
  }

  const host = normaliseHost(
    request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? ""
  )
  const kind = classifyHost(host)

  if (kind.kind === "app") {
    const url = new URL(LANDING_URL)
    url.searchParams.set("utm_source", host)
    url.searchParams.set("utm_medium", "redirect")
    url.searchParams.set("utm_campaign", "app_host")
    return NextResponse.redirect(url, 307)
  }
  if (kind.kind === "other") return plainPage(404)

  const res = await resolveHandle(kind.handle, host)
  switch (res.state) {
    case "live":
      return NextResponse.next()
    case "redirect": {
      const target = new URL(res.to)
      if (res.keepPath) {
        target.pathname = pathname
        target.search = search
      }
      const response = NextResponse.redirect(target, res.permanent ? 308 : 307)
      // A rename is permanent for search engines, but browsers only remember it
      // for an hour so renaming back still works.
      response.headers.set(
        "Cache-Control",
        res.permanent ? "public, max-age=3600" : "no-store"
      )
      return response
    }
    case "unavailable":
      return plainPage(410)
    case "down":
      return plainPage(503)
    default:
      return plainPage(404)
  }
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
}
