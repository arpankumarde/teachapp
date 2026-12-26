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
