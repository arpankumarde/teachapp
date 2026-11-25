"use client"

// Browser-side calls to Testkart's API through this app's /api/<audience>/* proxy,
// which adds the signed-in teacher's or student's bearer token.

export type Audience = "teacher" | "student"

export class ClientApiError extends Error {
  constructor(
    message: string,
    public status: number
  ) {
    super(message)
  }
}

function errorMessage(payload: unknown, status: number) {
  if (payload && typeof payload === "object") {
    const p = payload as { error?: unknown; details?: unknown }
    if (typeof p.details === "string") return p.details
    if (typeof p.error === "string") return p.error
    if (Array.isArray(p.error)) {
      return p.error
        .map((e) => (typeof e === "string" ? e : e?.message))
        .join(", ")
    }
  }
  return `Request failed (${status})`
}

export async function call<T = unknown>(
  audience: Audience,
  path: string,
  body?: unknown
): Promise<T> {
  const res = await fetch(`/api/${audience}/${path.replace(/^\/+/, "")}`, {
    method: body === undefined ? "GET" : "POST",
    headers: { "Content-Type": "application/json", "x-teachapp": "1" },
    body: body === undefined ? undefined : JSON.stringify({ json: body }),
  })
  const text = await res.text()
  let data: unknown = null
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    throw new ClientApiError(`Unexpected response (${res.status})`, res.status)
  }
  const payload = (data as { json?: unknown } | null)?.json ?? data
  if (!res.ok || (payload as { error?: unknown } | null)?.error) {
    throw new ClientApiError(errorMessage(payload, res.status), res.status)
  }
  return payload as T
}

export const teacherApi = <T = unknown>(path: string, body?: unknown) =>
  call<T>("teacher", path, body)

export const studentApi = <T = unknown>(path: string, body?: unknown) =>
  call<T>("student", path, body)

export function qs(
  params: Record<string, string | number | boolean | null | undefined>
) {
  const sp = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "") sp.set(k, String(v))
  }
  const s = sp.toString()
  return s ? `?${s}` : ""
}
