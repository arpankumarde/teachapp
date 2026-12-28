"use client"

import { apiErrorMessage } from "./error-text"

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

export async function call<T = unknown>(
  audience: Audience,
  path: string,
  body?: unknown,
  // A few newer Testkart endpoints take the body as it is.
  { plain = false }: { plain?: boolean } = {}
): Promise<T> {
  const res = await fetch(`/api/${audience}/${path.replace(/^\/+/, "")}`, {
    method: body === undefined ? "GET" : "POST",
    headers: { "Content-Type": "application/json", "x-teachapp": "1" },
    body:
      body === undefined
        ? undefined
        : JSON.stringify(plain ? body : { json: body }),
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
    throw new ClientApiError(apiErrorMessage(payload, res.status), res.status)
  }
  return payload as T
}

// A file, such as an invoice PDF. Errors still come back as JSON.
export async function studentFile(path: string): Promise<Blob> {
  const res = await fetch(`/api/student/${path}`, {
    headers: { "x-teachapp": "1" },
  })
  if (res.ok) return res.blob()
  const data = (await res.json().catch(() => null)) as { json?: unknown } | null
  throw new ClientApiError(
    apiErrorMessage(data?.json ?? data, res.status),
    res.status
  )
}

export const teacherApi = <T = unknown>(path: string, body?: unknown) =>
  call<T>("teacher", path, body)

export const studentApi = <T = unknown>(
  path: string,
  body?: unknown,
  options?: { plain?: boolean }
) => call<T>("student", path, body, options)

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
