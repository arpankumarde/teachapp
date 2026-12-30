"use client"

import { ArrowRight, ClipboardList, X } from "lucide-react"
import Link from "next/link"
import { useEffect, useState } from "react"
import { buttonVariants } from "@/components/ui/button"
import type { PromotedForm } from "@/lib/forms"
import { rupees } from "@/lib/product"
import { cn } from "@/lib/utils"

const OPEN_AFTER_MS = 1200

// Closing the card leaves the small button, until the page is loaded again.
let closed = false

// The card in the corner for the form the teacher is promoting.
export function FormPopup({ form }: { form: PromotedForm }) {
  // Null until the card is first due, so nothing flashes in the corner before it.
  const [open, setOpen] = useState<boolean | null>(null)

  useEffect(() => {
    const timer = window.setTimeout(
      () => setOpen(!closed),
      closed ? 0 : OPEN_AFTER_MS
    )
    return () => window.clearTimeout(timer)
  }, [])

  if (open === null) return null

  function close() {
    closed = true
    setOpen(false)
  }

  if (!open)
    return (
      <button
        type="button"
        onClick={() => {
          closed = false
          setOpen(true)
        }}
        className={cn(
          buttonVariants({ size: "lg" }),
          "fixed end-3 bottom-3 z-30 h-12 max-w-[min(18rem,calc(100vw-1.5rem))] gap-2 rounded-full px-5 text-sm font-bold shadow-[0_10px_24px_rgb(20_14_40/0.25)] motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-95 sm:end-6 sm:bottom-6"
        )}
      >
        <ClipboardList className="size-5 shrink-0" aria-hidden />
        <span className="truncate">{form.title}</span>
      </button>
    )

  return (
    <section
      aria-labelledby="promoted-form-title"
      onKeyDown={(e) => {
        if (e.key === "Escape") close()
      }}
      className="fixed end-3 bottom-3 z-30 w-[calc(100vw-1.5rem)] max-w-84 drop-shadow-[0_18px_30px_rgb(20_14_40/0.2)] duration-300 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-6 sm:end-6 sm:bottom-6"
    >
      <div className="relative max-h-[calc(100dvh-11rem)] overflow-y-auto rounded-3xl border bg-card text-card-foreground [scrollbar-width:none]">
        <button
          type="button"
          aria-label="Close"
          onClick={close}
          className="absolute end-3 top-3 z-10 flex size-10 items-center justify-center rounded-full border bg-card text-card-foreground transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/40"
        >
          <X className="size-5" aria-hidden />
        </button>
        {form.coverUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={form.coverUrl}
            alt=""
            className="aspect-video w-full border-b object-cover max-sm:hidden"
          />
        )}
        <div className="flex flex-col gap-3 p-5">
          <p
            className={cn(
              "flex min-h-10 items-center gap-2 pe-12 text-sm font-semibold text-primary",
              form.coverUrl && "sm:min-h-0 sm:pe-0"
            )}
          >
            <ClipboardList className="size-5" aria-hidden />
            {form.amount > 0 ? rupees(form.amount) : "Free"}
          </p>
          <h2
            id="promoted-form-title"
            className="line-clamp-2 text-xl leading-[1.25] font-bold tracking-[-0.01em] text-balance wrap-anywhere"
          >
            {form.title}
          </h2>
          {form.description && (
            <p className="line-clamp-3 text-sm leading-relaxed wrap-anywhere text-muted-foreground">
              {form.description}
            </p>
          )}
          <Link
            href={`/forms/${form.id}`}
            onClick={close}
            className={cn(
              buttonVariants({ size: "lg" }),
              "mt-1 h-12 w-full text-base font-bold"
            )}
          >
            {form.amount > 0
              ? `Register for ${rupees(form.amount)}`
              : "Fill the form"}
            <ArrowRight aria-hidden />
          </Link>
        </div>
      </div>
    </section>
  )
}
