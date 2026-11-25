"use client"

import { useState } from "react"
import { Badge } from "@/components/ui/badge"
import {
  Pagination,
  PaginationContent,
  PaginationItem,
} from "@/components/ui/pagination"
import { toast } from "@/components/ui/toast"
import {
  Button,
  ErrorText,
  Field,
  Input,
  Loading,
  Section,
  Select,
  useAction,
  useLoad,
} from "@/components/dash"
import { qs, teacherApi } from "@/lib/client"

// Shared by the live tests, notes and bundles pages.

export type ContentType =
  "mock_test" | "course" | "digital_product" | "course_bundle" | "live_test"

export type Visibility = "public" | "unlisted"

export type Rejection = { reason: string | null; rejectedAt: string | null }

export type AffectedBundle = {
  id: number
  title: string
  visibility: Visibility
}

type VisibilityStatus = {
  visibility: Visibility
  publicationStatus: string
  live: boolean
  inReview: boolean
  publicPath: string | null
  publicRequestRejection: Rejection | null
}

type ExpiryStatus = {
  expiryDay: string | null
  expiresAt: string | null
  expiredAt: string | null
  expired: boolean
  status: string
  relistVisibility: Visibility
  canRelist: boolean
  live: boolean
  visibility: Visibility
  title: string
}

export const VISIBILITY_OPTIONS = [
  { value: "public", label: "Public - listed and searchable" },
  { value: "unlisted", label: "Unlisted - open from its link only" },
]

const STATUS_LABELS: Record<string, string> = {
  draft: "Draft",
  in_review: "Pending review",
  rejected: "Rejected",
  published: "Published",
  unlisted: "Unlisted",
  public_pending: "Pending review",
  public_rejected: "Rejected",
  active: "Active",
  expiring_soon: "Expiring soon",
  expired: "Expired",
  archived: "Archived",
  unpublished: "Unpublished",
  upcoming: "Upcoming",
  live: "Live",
  ended: "Ended",
  registration_closed: "Registration closed",
  seats_full: "Seats full",
  scheduled: "Scheduled",
}

export function StatusBadge({ status }: { status: string }) {
  const variant =
    status === "published" || status === "active" || status === "live"
      ? "default"
      : status.includes("rejected") || status === "expired"
        ? "destructive"
        : status.includes("pending") || status === "in_review"
          ? "secondary"
          : "outline"
  return <Badge variant={variant}>{STATUS_LABELS[status] ?? status}</Badge>
}

export function notify(title: string, description?: string) {
  toast.add({ title, description })
}

export function toLocalInput(d: string | Date | null | undefined) {
  if (!d) return ""
  const date = new Date(d)
  if (Number.isNaN(date.getTime())) return ""
  const off = date.getTimezoneOffset() * 60000
  return new Date(date.getTime() - off).toISOString().slice(0, 16)
}

export function fromLocalInput(v: string) {
  return v ? new Date(v).toISOString() : null
}

export function splitList(v: string) {
  return v
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
}

export function numOrNull(v: string) {
  return v.trim() === "" ? null : Number(v)
}

// Returns only the keys whose value differs from the baseline, so locked
// fields on a published item are not resent.
export function changedFields<T extends Record<string, unknown>>(
  next: T,
  base: T
): Partial<T> {
  const out: Partial<T> = {}
  for (const k of Object.keys(next) as (keyof T)[]) {
    if (JSON.stringify(next[k]) !== JSON.stringify(base[k])) out[k] = next[k]
  }
  return out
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
    <Pagination className="mt-3">
      <PaginationContent>
        <PaginationItem>
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => onPage(page - 1)}
          >
            Previous
          </Button>
        </PaginationItem>
        <PaginationItem>
          <span className="px-3 text-sm">
            Page {page} of {pages}
          </span>
        </PaginationItem>
        <PaginationItem>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= pages}
            onClick={() => onPage(page + 1)}
          >
            Next
          </Button>
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  )
}

// Checks which published bundles hold the items and asks before they are
// taken down with them. Returns null when the teacher cancels.
export async function confirmBundleUnpublish(
  itemType: "course" | "test" | "digital_product",
  ids: number[]
): Promise<boolean | null> {
  const res = await teacherApi<{ bundles: AffectedBundle[] }>(
    "teacher/bundles/containing" + qs({ itemType, ids: ids.join(",") })
  )
  if (!res.bundles.length) return false
  const names = res.bundles.map((b) => b.title).join(", ")
  const ok = window.confirm(
    `These published bundles will be unpublished too: ${names}. Continue?`
  )
  return ok ? true : null
}

// Visibility, review state, rejection reason, withdraw and expiry for one item.
export function ContentPanels({
  contentType,
  contentId,
  onChange,
}: {
  contentType: ContentType
  contentId: number
  onChange?: () => void
}) {
  const query = qs({ contentType, contentId })
  const vis = useLoad(
    () =>
      teacherApi<VisibilityStatus>("teacher/content-visibility/status" + query),
    [query]
  )
  const rej = useLoad(
    () =>
      teacherApi<{ rejection: Rejection | null }>(
        "teacher/content-reviews/rejection" + query
      ),
    [query]
  )
  const exp = useLoad(
    () => teacherApi<ExpiryStatus>("teacher/content-expiry/status" + query),
    [query]
  )
  const act = useAction()
  const [expiryDay, setExpiryDay] = useState<string | null>(null)

  const refresh = () => {
    vis.reload()
    rej.reload()
    exp.reload()
    onChange?.()
  }

  const setVisibility = async (visibility: string) => {
    const res = await act.run(() =>
      teacherApi<{ title: string; message: string }>(
        "teacher/content-visibility/update",
        { contentType, contentId, visibility }
      )
    )
    if (res) {
      notify(res.title, res.message)
      refresh()
    }
  }

  const withdraw = async () => {
    const res = await act.run(() =>
      teacherApi<{ message: string }>("teacher/content-reviews/withdraw", {
        contentType,
        contentId,
      })
    )
    if (res) {
      notify("Withdrawn from review", res.message)
      refresh()
    }
  }

  const saveExpiry = async (day: string | null) => {
    const res = await act.run(() =>
      teacherApi("teacher/content-expiry/update", {
        contentType,
        contentId,
        expiryDay: day,
      })
    )
    if (res) {
      notify(day ? "Expiry date saved" : "Expiry removed")
      setExpiryDay(null)
      refresh()
    }
  }

  const relist = async () => {
    const res = await act.run(() =>
      teacherApi("teacher/content-expiry/relist", { contentType, contentId })
    )
    if (res) {
      notify("Relisted")
      refresh()
    }
  }

  const rejection = rej.data?.rejection ?? vis.data?.publicRequestRejection

  return (
    <Section title="Visibility, review and expiry">
      {(vis.loading || exp.loading) && <Loading />}
      <ErrorText>{vis.error || rej.error || exp.error || act.error}</ErrorText>
      {vis.data && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span>Status:</span>
            <StatusBadge status={vis.data.publicationStatus} />
            {vis.data.publicPath && (
              <span className="text-muted-foreground">
                Public path: {vis.data.publicPath}
              </span>
            )}
          </div>
          {rejection && (
            <ErrorText>
              Rejected by review
              {rejection.reason ? `: ${rejection.reason}` : "."}
            </ErrorText>
          )}
          <Field label="Visibility">
            <Select
              value={vis.data.visibility}
              disabled={act.busy}
              options={VISIBILITY_OPTIONS}
              onChange={(e) => setVisibility(e.target.value)}
            />
          </Field>
          {vis.data.inReview && (
            <div>
              <Button
                variant="outline"
                size="sm"
                disabled={act.busy}
                onClick={withdraw}
              >
                Withdraw from review
              </Button>
            </div>
          )}
        </div>
      )}
      {exp.data && (
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span>Listing:</span>
            <StatusBadge status={exp.data.status} />
            {exp.data.expiryDay && (
              <span>Last day on sale: {exp.data.expiryDay}</span>
            )}
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <Field
              label="Last day on sale"
              hint="Unlisted automatically after this date. Buyers keep access."
            >
              <Input
                type="date"
                value={expiryDay ?? exp.data.expiryDay ?? ""}
                onChange={(e) => setExpiryDay(e.target.value)}
              />
            </Field>
            <Button
              size="sm"
              disabled={act.busy || !(expiryDay ?? exp.data.expiryDay)}
              onClick={() => saveExpiry(expiryDay ?? exp.data!.expiryDay)}
            >
              Save expiry
            </Button>
            {exp.data.expiryDay && (
              <Button
                size="sm"
                variant="outline"
                disabled={act.busy}
                onClick={() => saveExpiry(null)}
              >
                Remove expiry
              </Button>
            )}
            {exp.data.canRelist && (
              <Button
                size="sm"
                variant="secondary"
                disabled={act.busy}
                onClick={relist}
              >
                Relist
              </Button>
            )}
          </div>
        </div>
      )}
    </Section>
  )
}
