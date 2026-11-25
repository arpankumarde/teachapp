"use client"

import { useEffect, useRef, useState } from "react"
import { Button, ErrorText, Loading } from "@/components/dash"
import { studentApi } from "@/lib/client"
import { loginHref, useStudentLoad } from "../_lib/student"

// Testkart's web reader: the note is opened through reader/info and each page
// comes from reader/page as a server-rendered image, so the file itself and
// any link to it never reach the browser. Pages load only as they scroll near.

type ReaderInfo = {
  title: string
  totalPages: number
  firstPage: { width: number; height: number }
}

function noteQuery(productId: number, fileId: number | null) {
  const q = new URLSearchParams({ type: "note", productId: String(productId) })
  if (fileId != null) q.set("fileId", String(fileId))
  return q
}

export function PageReader({
  productId,
  fileId,
}: {
  productId: number
  fileId: number | null
}) {
  const query = noteQuery(productId, fileId).toString()
  const { data, error, loading } = useStudentLoad(
    () => studentApi<ReaderInfo>(`reader/info?${query}`),
    [query]
  )

  if (loading) return <Loading />
  if (error || !data)
    return <ErrorText>{error ?? "Could not open this note"}</ErrorText>
  if (data.totalPages < 1) return <ErrorText>This note has no pages.</ErrorText>

  const ratio =
    data.firstPage.width > 0 && data.firstPage.height > 0
      ? `${data.firstPage.width} / ${data.firstPage.height}`
      : "1 / 1.414"

  return (
    <div
      className="flex max-h-[85vh] flex-col items-center gap-3 overflow-y-auto rounded-xl border bg-muted p-3 select-none"
      onContextMenu={(e) => e.preventDefault()}
    >
      {Array.from({ length: data.totalPages }, (_, i) => (
        <ReaderPage key={i} query={query} page={i + 1} ratio={ratio} />
      ))}
      <span className="text-xs text-muted-foreground">
        {data.totalPages} pages
      </span>
    </div>
  )
}

function ReaderPage({
  query,
  page,
  ratio,
}: {
  query: string
  page: number
  ratio: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)
  const [src, setSrc] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const el = ref.current
    if (!el || visible) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) setVisible(true)
      },
      { rootMargin: "800px 0px" }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [visible])

  useEffect(() => {
    if (!visible) return
    let alive = true
    let objectUrl: string | null = null
    fetch(`/api/student/reader/page?${query}&page=${page}`, {
      headers: { "x-teachapp": "1" },
    })
      .then(async (res) => {
        if (res.status === 401) {
          window.location.assign(loginHref())
          return
        }
        if (res.status === 429)
          throw new Error("Too many pages opened. Wait a minute and retry.")
        if (!res.ok) throw new Error(`Could not load page ${page}`)
        const blob = await res.blob()
        if (!alive) return
        objectUrl = URL.createObjectURL(blob)
        setSrc(objectUrl)
        setError(null)
      })
      .catch((e) => {
        if (alive)
          setError(
            e instanceof Error ? e.message : `Could not load page ${page}`
          )
      })
    return () => {
      alive = false
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [visible, query, page, attempt])

  return (
    <div
      ref={ref}
      className="flex w-full max-w-3xl items-center justify-center bg-white shadow-sm"
      style={{ aspectRatio: ratio }}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={`Page ${page}`}
          draggable={false}
          className="h-full w-full object-contain"
        />
      ) : error ? (
        <div className="flex flex-col items-center gap-2 p-4 text-center">
          <ErrorText>{error}</ErrorText>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setAttempt((n) => n + 1)}
          >
            Retry
          </Button>
        </div>
      ) : (
        <span className="text-sm text-neutral-700">Page {page}</span>
      )}
    </div>
  )
}
