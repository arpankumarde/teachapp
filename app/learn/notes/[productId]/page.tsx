"use client"

import { useParams } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import {
  Button,
  ErrorText,
  LinkButton,
  Loading,
  PageTitle,
  Section,
  useAction,
} from "@/components/dash"
import { qs, studentApi } from "@/lib/client"
import { hasEnded } from "@/lib/plans"
import { AccessNote } from "../../_components/access-note"
import { DownloadRequest } from "../../_components/download-request"
import {
  NoteContents,
  type NoteFile,
  type NoteSection,
  type NoteText,
  type OpenNote,
} from "../../_components/note-contents"
import { NoteTextReader } from "../../_components/note-text"
import { PageReader } from "../../_components/page-reader"
import { PdfFrame } from "../../_components/pdf-frame"
import { ReviewButton } from "../../_components/review"
import { saleHref, useScope } from "../../_lib/scope"
import { useGuard, useStudentLoad } from "../../_lib/student"
import type { Purchase } from "../../_lib/types"

type Contents = {
  files: NoteFile[]
  sections?: NoteSection[]
  texts?: NoteText[]
  allowDownload: boolean
}

const MAIN_FILE: OpenNote = { kind: "file", id: null }

type Link = { downloadUrl: string; expiresAt: string }

export default function NotePage() {
  const params = useParams<{ productId: string }>()
  const productId = Number(params.productId)
  const scope = useScope()
  const guard = useGuard()
  const action = useAction()
  const [open, setOpen] = useState<OpenNote | null>(null)
  const reader = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (open) reader.current?.scrollIntoView({ block: "start" })
  }, [open])

  const { data, error, loading } = useStudentLoad(async () => {
    const [content, purchases] = await Promise.all([
      studentApi<Contents>(`student/shop/files${qs({ productId })}`).catch(
        (e: unknown) => ({ failed: e })
      ),
      studentApi<{ purchases: Purchase[] }>(
        "student/shop/purchases?page=1&limit=100"
      ).catch(() => ({ purchases: [] as Purchase[] })),
    ])
    const purchase = purchases.purchases.find((p) => p.productId === productId)
    const title = purchase?.title ?? "Study notes"
    // Files are refused once access has ended; the page then offers to renew it.
    if (purchase && hasEnded(purchase.accessExpiresAt))
      return {
        files: [],
        sections: [],
        texts: [],
        allowDownload: false,
        ended: true,
        title,
        purchase,
      }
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
  const { files, sections = [], texts = [] } = data
  const openTitle =
    (open?.kind === "text"
      ? texts.find((t) => t.id === open.id)
      : files.find((f) => f.id === open?.id)
    )?.title ?? data.title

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
        <Section title="Contents">
          {purchase && !data.allowDownload && (
            <DownloadRequest
              productId={productId}
              status={purchase.downloadRequestStatus}
            />
          )}
          {files.length === 0 && (
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => setOpen(MAIN_FILE)}>Read</Button>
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
          )}
          {files.length + texts.length > 0 && (
            <NoteContents
              files={files}
              texts={texts}
              sections={sections}
              open={open}
              busy={action.busy}
              onOpen={setOpen}
              onDownload={data.allowDownload ? download : undefined}
            />
          )}
        </Section>
      )}

      {open && (
        <div ref={reader} className="scroll-mt-20">
          <Section title={openTitle}>
            {open.kind === "text" ? (
              <NoteTextReader
                key={`text-${open.id}`}
                productId={productId}
                textId={open.id}
              />
            ) : data.allowDownload ? (
              <PdfFrame
                key={`file-${open.id}`}
                title={openTitle}
                getUrl={async () => (await link(open.id)).downloadUrl}
              />
            ) : (
              <PageReader
                key={`file-${open.id}`}
                productId={productId}
                fileId={open.id}
              />
            )}
          </Section>
        </div>
      )}
    </div>
  )
}
