"use client"

import { useParams } from "next/navigation"
import { useState } from "react"
import {
  Button,
  ErrorText,
  LinkButton,
  Loading,
  PageTitle,
  Section,
  Table,
  useAction,
} from "@/components/dash"
import { qs, studentApi } from "@/lib/client"
import { hasEnded } from "@/lib/plans"
import { AccessNote } from "../../_components/access-note"
import { PageReader } from "../../_components/page-reader"
import { PdfFrame } from "../../_components/pdf-frame"
import { ReviewButton } from "../../_components/review"
import { saleHref, useScope } from "../../_lib/scope"
import { useGuard, useStudentLoad } from "../../_lib/student"
import type { Purchase } from "../../_lib/types"

type NoteFile = {
  id: number
  title: string
  fileSizeBytes: number | null
  pageCount: number | null
  orderIndex: number
}

type Link = { downloadUrl: string; expiresAt: string }

function size(bytes: number | null) {
  if (!bytes) return "-"
  return bytes > 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1)} MB`
    : `${Math.ceil(bytes / 1024)} KB`
}

export default function NotePage() {
  const params = useParams<{ productId: string }>()
  const productId = Number(params.productId)
  const scope = useScope()
  const guard = useGuard()
  const action = useAction()
  // undefined: nothing open, null: the note's main file
  const [open, setOpen] = useState<number | null | undefined>(undefined)

  const { data, error, loading } = useStudentLoad(async () => {
    const [content, purchases] = await Promise.all([
      studentApi<{ files: NoteFile[]; allowDownload: boolean }>(
        `student/shop/files${qs({ productId })}`
      ).catch((e: unknown) => ({ failed: e })),
      studentApi<{ purchases: Purchase[] }>(
        "student/shop/purchases?page=1&limit=100"
      ).catch(() => ({ purchases: [] as Purchase[] })),
    ])
    const purchase = purchases.purchases.find((p) => p.productId === productId)
    const title = purchase?.title ?? "Study notes"
    // Files are refused once access has ended; the page then offers to renew it.
    if (purchase && hasEnded(purchase.accessExpiresAt))
      return { files: [], allowDownload: false, ended: true, title, purchase }
    if ("failed" in content) throw content.failed
    return { ...content, ended: false, title, purchase }
  }, [productId])

  const link = (fileId: number | null) =>
    guard(() =>
      studentApi<Link>("student/shop/download", {
        productId,
        ...(fileId != null ? { fileId } : {}),
      })
    )

  async function download(fileId: number | null) {
    const res = await action.run(() => link(fileId))
    if (res) window.location.assign(res.downloadUrl)
  }

  if (loading) return <Loading />
  if (error || !data)
    return <ErrorText>{error ?? "Study notes not found"}</ErrorText>

  const { purchase } = data
  const files = [...data.files].sort((a, b) => a.orderIndex - b.orderIndex)
  const openTitle =
    open === null ? data.title : (files.find((f) => f.id === open)?.title ?? "")

  return (
    <div className="flex flex-col gap-4">
      <PageTitle
        actions={<LinkButton href="/learn/notes">All notes</LinkButton>}
      >
        {data.title}
      </PageTitle>
      <ErrorText>{action.error}</ErrorText>
      {purchase && (
        <AccessNote
          expiresAt={purchase.accessExpiresAt}
          storeHref={saleHref(scope, "notes", {
            id: productId,
            slug: purchase.slug,
          })}
        />
      )}
      {purchase && !data.ended && (
        <ReviewButton
          kind="notes"
          id={productId}
          title={data.title}
          given={
            purchase.hasReviewed
              ? { rating: purchase.reviewRating, text: purchase.reviewText }
              : null
          }
        />
      )}

      {!data.ended && (
        <Section title="Files">
          {files.length === 0 ? (
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => setOpen(null)}>Read</Button>
              {data.allowDownload && (
                <Button
                  variant="outline"
                  disabled={action.busy}
                  onClick={() => download(null)}
                >
                  Download PDF
                </Button>
              )}
            </div>
          ) : (
            <Table
              rows={files}
              rowKey={(f) => f.id}
              columns={[
                { label: "File", render: (f) => f.title },
                { label: "Pages", render: (f) => f.pageCount ?? "-" },
                { label: "Size", render: (f) => size(f.fileSizeBytes) },
                {
                  label: "Actions",
                  render: (f) => (
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant={open === f.id ? "default" : "outline"}
                        onClick={() => setOpen(f.id)}
                      >
                        Read
                      </Button>
                      {data.allowDownload && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={action.busy}
                          onClick={() => download(f.id)}
                        >
                          Download
                        </Button>
                      )}
                    </div>
                  ),
                },
              ]}
            />
          )}
        </Section>
      )}

      {open !== undefined && (
        <Section title={openTitle}>
          {data.allowDownload ? (
            <PdfFrame
              key={String(open)}
              title={openTitle}
              getUrl={async () => (await link(open)).downloadUrl}
            />
          ) : (
            <PageReader
              key={String(open)}
              productId={productId}
              fileId={open}
            />
          )}
        </Section>
      )}
    </div>
  )
}
