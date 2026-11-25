"use client"

import { useEffect, useRef, useState } from "react"
import { ErrorText, Loading } from "@/components/dash"
import { loginHref } from "../_lib/student"

// Storage links are cross-origin and some are signed as attachments, so the
// file is read through Testkart's files/pdf-proxy (via this app's student
// proxy) and shown from a local blob URL in the browser's PDF viewer.
export function PdfFrame({
  getUrl,
  title,
}: {
  getUrl: () => Promise<string>
  title: string
}) {
  const getUrlRef = useRef(getUrl)
  const [src, setSrc] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    getUrlRef.current = getUrl
  })

  useEffect(() => {
    let alive = true
    let objectUrl: string | null = null
    ;(async () => {
      try {
        const fileUrl = await getUrlRef.current()
        const res = await fetch(
          `/api/student/files/pdf-proxy?url=${encodeURIComponent(fileUrl)}`,
          { headers: { "x-teachapp": "1" } }
        )
        if (res.status === 401) {
          window.location.assign(loginHref())
          return
        }
        if (!res.ok) throw new Error(`Could not open the file (${res.status})`)
        const blob = new Blob([await res.arrayBuffer()], {
          type: "application/pdf",
        })
        if (!alive) return
        objectUrl = URL.createObjectURL(blob)
        setSrc(objectUrl)
      } catch (e) {
        if (alive)
          setError(e instanceof Error ? e.message : "Could not open the file")
      }
    })()
    return () => {
      alive = false
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [])

  if (error) return <ErrorText>{error}</ErrorText>
  if (!src) return <Loading />
  return (
    <iframe
      src={src}
      title={title}
      className="h-[80vh] w-full rounded-xl border bg-white"
    />
  )
}
