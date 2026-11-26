import { BASE_URL } from "./api"
import { getToken, type Audience } from "./session"
import { getTeacher } from "./teacher"

// Floot paths each audience may reach through /api/<audience>/*.
const ALLOWED: Record<Audience, RegExp> = {
  teacher:
    /^(teacher|mentorship|payment\/payu\/recurring|payment\/payu\/subscription|upload|upload-limits|exams|exam-subjects|files|auth\/session|auth\/send_otp|auth\/verify_otp|auth\/send-email-otp|auth\/verify-email-otp|tests\/details|courses\/details|live-tests\/details|shop\/details|bundles\/details|reviews)(\/|$)/,
  student:
    /^(student|reader|courses|tests|live-tests|shop|bundles|files|reviews|orders|cart|promo-codes|exams|upload|mentorship|payment\/cashfree\/verify|auth\/session)(\/|$)/,
}

export async function proxy(
  audience: Audience,
  request: Request,
  segments: string[]
) {
  // Plain cross-site forms cannot set this header, which blocks CSRF through the cookie.
  if (request.headers.get("x-teachapp") !== "1") {
    return Response.json({ error: "Forbidden" }, { status: 403 })
  }

  const path = segments.map(encodeURIComponent).join("/")
  if (!ALLOWED[audience].test(path)) {
    return Response.json({ error: "Not allowed" }, { status: 403 })
  }

  let token: string | null
  if (audience === "teacher") {
    const teacher = await getTeacher()
    token = teacher?.token ?? null
  } else {
    token = await getToken("student")
  }
  if (!token) {
    return Response.json({ error: "Not authenticated" }, { status: 401 })
  }

  const search = new URL(request.url).search
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
    "Content-Type": request.headers.get("content-type") ?? "application/json",
  }
  const res = await fetch(`${BASE_URL}/_api/${path}${search}`, {
    method: request.method,
    headers,
    body: request.method === "GET" ? undefined : await request.arrayBuffer(),
    cache: "no-store",
  })

  return new Response(res.body, {
    status: res.status,
    headers: {
      "Content-Type": res.headers.get("content-type") ?? "application/json",
    },
  })
}
