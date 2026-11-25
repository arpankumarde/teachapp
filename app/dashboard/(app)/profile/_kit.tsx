"use client"

import { ClientApiError } from "@/lib/client"
import { Badge } from "@/components/ui/badge"
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp"
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"

// Shared pieces for the profile, team, plan, support, trash, account and posts pages.

// teacherApi sends plain JSON, but endpoints with z.date() inputs need superjson's
// Date annotation. Calendar dates travel as UTC midnight, as on the Testkart web.
export async function postWithDates<T>(
  path: string,
  body: Record<string, unknown>,
  dateKeys: string[]
): Promise<T> {
  const json: Record<string, unknown> = { ...body }
  const values: Record<string, string[]> = {}
  for (const k of dateKeys) {
    const v = json[k]
    if (typeof v === "string" && v) {
      json[k] = new Date(`${v.slice(0, 10)}T00:00:00.000Z`).toISOString()
      values[k] = ["Date"]
    } else {
      json[k] = null
    }
  }
  const res = await fetch(`/api/teacher/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-teachapp": "1" },
    body: JSON.stringify(
      Object.keys(values).length ? { json, meta: { values } } : { json }
    ),
  })
  const text = await res.text()
  let data: unknown = null
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    throw new ClientApiError(`Unexpected response (${res.status})`, res.status)
  }
  const payload = ((data as { json?: unknown } | null)?.json ?? data) as {
    error?: unknown
  } | null
  if (!res.ok || payload?.error) {
    const err = payload?.error
    const message =
      typeof err === "string"
        ? err
        : Array.isArray(err)
          ? err.map((e) => (typeof e === "string" ? e : e?.message)).join(", ")
          : `Request failed (${res.status})`
    throw new ClientApiError(message, res.status)
  }
  return payload as T
}

export function OtpInput({
  length,
  value,
  onChange,
}: {
  length: number
  value: string
  onChange: (v: string) => void
}) {
  return (
    <InputOTP maxLength={length} value={value} onChange={onChange}>
      <InputOTPGroup>
        {Array.from({ length }, (_, i) => (
          <InputOTPSlot key={i} index={i} />
        ))}
      </InputOTPGroup>
    </InputOTP>
  )
}

export function StatusBadge({ status }: { status: string | null | undefined }) {
  if (!status) return null
  const s = status.toLowerCase()
  const variant =
    s === "active" ||
    s === "approved" ||
    s === "completed" ||
    s === "open" ||
    s === "claimed"
      ? "default"
      : s === "rejected" ||
          s === "failed" ||
          s === "cancelled" ||
          s === "expired"
        ? "destructive"
        : s === "pending"
          ? "secondary"
          : "outline"
  return <Badge variant={variant}>{status.replace(/_/g, " ")}</Badge>
}

export function Pager({
  page,
  total,
  limit,
  onPage,
}: {
  page: number
  total: number
  limit: number
  onPage: (p: number) => void
}) {
  const pages = Math.max(1, Math.ceil(total / limit))
  if (pages <= 1) return null
  return (
    <Pagination>
      <PaginationContent>
        <PaginationItem>
          <PaginationPrevious
            href="#"
            aria-disabled={page <= 1}
            onClick={(e) => {
              e.preventDefault()
              if (page > 1) onPage(page - 1)
            }}
          />
        </PaginationItem>
        <PaginationItem>
          <span className="px-2 text-sm">
            Page {page} of {pages}
          </span>
        </PaginationItem>
        <PaginationItem>
          <PaginationNext
            href="#"
            aria-disabled={page >= pages}
            onClick={(e) => {
              e.preventDefault()
              if (page < pages) onPage(page + 1)
            }}
          />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  )
}

export const csv = (v: string) =>
  v
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)

export const ORG_TYPES = [
  { value: "coaching", label: "Coaching institute" },
  { value: "school", label: "School" },
  { value: "college", label: "College" },
  { value: "university", label: "University" },
  { value: "other", label: "Other" },
]
