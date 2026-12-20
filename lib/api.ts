import { apiErrorMessage } from "./error-text"
import { signatureHeaders, type Caller } from "./sign"

// Server only: never prefix this with NEXT_PUBLIC_, it has no business in the browser bundle.
export const BASE_URL = process.env.TESTKART_API_URL ?? "https://testkart.in"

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
  tags?: string[]
  // Signs the call for this student (lib/sign.ts); signed calls are never cached.
  caller?: Caller | null
  timeoutMs?: number
}

export async function api<T>(path: string, opts: ApiOptions = {}): Promise<T> {
  const url = new URL(`${BASE_URL}/_api/${path}`)
  const method = opts.method ?? "GET"
  const body =
    opts.body === undefined ? undefined : JSON.stringify({ json: opts.body })
  const headers: Record<string, string> = { "Content-Type": "application/json" }
  if (opts.token) headers.Authorization = `Bearer ${opts.token}`
  if (opts.caller) {
    Object.assign(
      headers,
      signatureHeaders(method, url, body ?? "", opts.caller)
    )
  }

  const res = await fetch(url, {
    method,
    headers,
    body,
    signal: opts.timeoutMs ? AbortSignal.timeout(opts.timeoutMs) : undefined,
    ...(opts.token ||
    opts.caller ||
    method === "POST" ||
    opts.revalidate === false
      ? { cache: "no-store" as const }
      : { next: { revalidate: opts.revalidate ?? 60, tags: opts.tags } }),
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
    throw new ApiError(apiErrorMessage(payload, res.status), res.status)
  }
  return payload as T
}
