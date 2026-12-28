import { BASE_URL } from "./api"
import { getCaller } from "./caller"
import { flags } from "./flags"
import { getToken, type Audience } from "./session"
import { signatureHeaders } from "./sign"
import { getStore } from "./store"
import { getTeacher } from "./teacher"

// Testkart paths each audience may reach through /api/<audience>/*. The student
// list names the exact paths the store pages call: wallet, Tcoins and cart
// paths are left out on purpose (PLAN.md decision 6).
const STUDENT =
  /^(student\/(test-item|course|test-attempts)\/[a-z-]+|student\/(enrolled-tests|enrolled-courses|bundles\/enrolled|saved-questions)|student\/shop\/(files|purchases|download|download-request)|student\/orders\/invoice|shop\/note-text|reader\/(info|page)|files\/pdf-proxy|live-tests\/(details|leaderboard)|tests\/leaderboard|series-folders|orders\/(list|details)|auth\/session)$/

const ONE_ON_ONE =
  /^(mentorship\/(purchase|packages\/[a-z-]+|bookings\/[a-z-]+|credits\/schedule|classroom\/(details|join|leave))|payment\/cashfree\/verify)$/

const TEACHER =
  /^(teacher|mentorship|payment\/payu\/recurring|payment\/payu\/subscription|upload|upload-limits|exams|exam-subjects|files|auth\/session|auth\/send_otp|auth\/verify_otp|auth\/send-email-otp|auth\/verify-email-otp|tests\/details|courses\/details|live-tests\/details|shop\/details|bundles\/details|reviews)(\/|$)/

function allowed(audience: Audience, path: string) {
  if (audience === "teacher")
    return flags.teacherDashboard && TEACHER.test(path)
  return STUDENT.test(path) || (flags.oneOnOne && ONE_ON_ONE.test(path))
}

export async function forward(
  audience: Audience,
  request: Request,
  segments: string[]
) {
  // Plain cross-site forms cannot set this header, which blocks CSRF through the cookie.
  if (request.headers.get("x-teachapp") !== "1") {
    return Response.json({ error: "Forbidden" }, { status: 403 })
  }

  const path = segments.map(encodeURIComponent).join("/")
  if (!allowed(audience, path)) {
    return Response.json({ error: "Not allowed" }, { status: 403 })
  }
  if (!(await getStore())) {
    return Response.json({ error: "Not found" }, { status: 404 })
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

  const url = new URL(`${BASE_URL}/_api/${path}${new URL(request.url).search}`)
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
    "Content-Type": request.headers.get("content-type") ?? "application/json",
  }
  let body: string | ArrayBuffer | undefined
  if (request.method !== "GET") {
    if (audience === "student") {
      body = await request.text()
      // Signed so that emails about it, such as a test result, come from this store.
      const caller = await getCaller()
      if (caller)
        Object.assign(
          headers,
          signatureHeaders(request.method, url, body, caller)
        )
    } else {
      body = await request.arrayBuffer()
    }
  }
  const res = await fetch(url, {
    method: request.method,
    headers,
    body,
    cache: "no-store",
  })

  return new Response(res.body, {
    status: res.status,
    headers: {
      "Content-Type": res.headers.get("content-type") ?? "application/json",
    },
  })
}
