"use client"

import "katex/dist/katex.min.css"
import { useMemo } from "react"
import { cn } from "@/lib/utils"
import { toSafeHtml } from "../_lib/html"

export function Html({
  html,
  className,
}: {
  html: string | null | undefined
  className?: string
}) {
  const safe = useMemo(() => toSafeHtml(html), [html])
  if (!safe) return null
  return (
    <div
      className={cn(
        "max-w-none text-base leading-relaxed break-words [&_.math-line]:overflow-x-auto [&_.math-line]:overflow-y-hidden [&_.math-line]:py-1 [&_img]:inline-block [&_img]:max-w-full [&_ol]:list-decimal [&_ol]:ps-5 [&_p]:mb-2 [&_p:last-child]:mb-0 [&_table]:border-collapse [&_td]:border [&_td]:px-2 [&_th]:border [&_th]:px-2 [&_ul]:list-disc [&_ul]:ps-5",
        className
      )}
      dangerouslySetInnerHTML={{ __html: safe }}
    />
  )
}

// A text note of study notes, which has headings and may have wide tables.
export function NoteHtml({
  html,
  className,
}: {
  html: string
  className?: string
}) {
  return (
    <Html
      html={html}
      className={cn(
        "max-w-[70ch] overflow-x-auto [&_h1]:mt-6 [&_h1]:mb-2 [&_h1]:text-2xl [&_h1]:font-bold [&_h2]:mt-6 [&_h2]:mb-2 [&_h2]:text-xl [&_h2]:font-bold [&_h3]:mt-4 [&_h3]:mb-1 [&_h3]:text-lg [&_h3]:font-semibold [&>:first-child]:mt-0",
        className
      )}
    />
  )
}
