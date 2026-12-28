"use client"

import dynamic from "next/dynamic"
import { useState } from "react"
import type { FreeText } from "@/lib/details"

// Brings the formula library along, which most product pages never need.
const NoteHtml = dynamic(() =>
  import("@/app/learn/_components/html").then((m) => m.NoteHtml)
)

// Text notes anyone can read before buying. NoteHtml needs a browser, so a text is drawn once opened.
export function FreeTexts({ texts }: { texts: FreeText[] }) {
  return (
    <div className="mt-4 divide-y overflow-hidden rounded-lg border">
      {texts.map((t) => (
        <FreeTextRow key={t.id} text={t} />
      ))}
    </div>
  )
}

function FreeTextRow({ text }: { text: FreeText }) {
  const [open, setOpen] = useState(false)
  return (
    <details onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary className="cursor-pointer px-4 py-3 text-[1.0625rem] font-semibold wrap-anywhere outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:ring-inset">
        {text.title}
      </summary>
      {open && <NoteHtml html={text.content} className="px-4 pb-4" />}
    </details>
  )
}
