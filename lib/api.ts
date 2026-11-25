export const BASE_URL =
  process.env.NEXT_PUBLIC_BASE_URL ?? "https://testkart.in"

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number
  ) {
    super(message)
  }
}

type ApiOptions = {
  method?: "GET" | "POST"
  body?: unknown
  token?: string | null
  revalidate?: number | false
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

export async function api<T>(path: string, opts: ApiOptions = {}): Promise<T> {
  const headers: Record<string, string> = { "Content-Type": "application/json" }
  if (opts.token) headers.Authorization = `Bearer ${opts.token}`

  const res = await fetch(`${BASE_URL}/_api/${path}`, {
    method: opts.method ?? "GET",
    headers,
    body:
      opts.body === undefined ? undefined : JSON.stringify({ json: opts.body }),
    ...(opts.token || opts.method === "POST" || opts.revalidate === false
      ? { cache: "no-store" as const }
      : { next: { revalidate: opts.revalidate ?? 60 } }),
  })

  const text = await res.text()
  let data: unknown = null
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    throw new ApiError(`Unexpected response (${res.status})`, res.status)
  }
  const payload = (data as { json?: unknown } | null)?.json ?? data

  if (!res.ok || (payload as { error?: unknown } | null)?.error) {
    throw new ApiError(errorMessage(payload, res.status), res.status)
  }
  return payload as T
}
