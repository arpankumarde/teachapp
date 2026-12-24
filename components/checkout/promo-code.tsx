"use client"

import { Tag } from "lucide-react"
import { useRouter } from "next/navigation"
import { useId, useState, useTransition } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  checkoutPath,
  type CheckoutFrom,
  type PublicCode,
} from "@/lib/checkout"
import { rupees } from "@/lib/product"
import { cn } from "@/lib/utils"

function describe(c: PublicCode) {
  const off =
    c.discountType === "percentage"
      ? `${c.discountValue}% off${c.maxDiscountAmount ? `, up to ${rupees(c.maxDiscountAmount)}` : ""}`
      : `${rupees(c.discountValue)} off`
  return c.minPurchaseAmount
    ? `${off} on ${rupees(c.minPurchaseAmount)} or more`
    : off
}

// The code lives in the address (?code=), so the server prices it, it survives signing in,
// and a teacher can share a checkout link with the code already filled in.
export function PromoCode({
  from,
  asked,
  applied,
  message,
  fine,
  offers,
}: {
  from: CheckoutFrom
  asked: string | null
  applied: { code: string; amount: number } | null
  // Why the asked code takes nothing off. `fine` when an offer already saves as much.
  message: string | null
  fine: boolean
  offers: PublicCode[]
}) {
  const router = useRouter()
  const [pending, start] = useTransition()
  const [text, setText] = useState(asked ?? "")
  const [empty, setEmpty] = useState(false)
  const id = useId()

  const use = (code: string | null) => {
    setText(code ?? "")
    setEmpty(false)
    start(() => router.replace(checkoutPath(from, code), { scroll: false }))
  }

  if (applied)
    return (
      <div className="flex items-center justify-between gap-3 rounded-lg bg-paper-notes py-2 ps-3 pe-2 text-paper-notes-ink">
        <p className="flex min-w-0 items-center gap-2 text-base font-semibold">
          <Tag className="size-4 shrink-0" aria-hidden />
          <span className="min-w-0 break-words">{applied.code} applied</span>
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="text-foreground"
          disabled={pending}
          onClick={() => use(null)}
          aria-label={`Remove code ${applied.code}`}
        >
          {pending ? "Removing..." : "Remove"}
        </Button>
      </div>
    )

  const note = empty ? "Enter a promo code." : message
  const problem = empty || (!!message && !fine)
  const others = offers.filter((o) => o.code !== asked)
  return (
    <div className="flex flex-col gap-3">
      <form
        noValidate
        className="flex flex-col gap-1.5"
        onSubmit={(e) => {
          e.preventDefault()
          const code = text.trim().toUpperCase()
          if (code) use(code)
          else setEmpty(true)
        }}
      >
        <label htmlFor={id} className="text-[0.9375rem] font-semibold">
          Promo code
        </label>
        <div className="flex gap-2">
          <Input
            id={id}
            name="code"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={50}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            aria-invalid={problem || undefined}
            aria-describedby={note ? `${id}-note` : undefined}
            className="h-11 text-base uppercase"
          />
          <Button
            type="submit"
            variant="outline"
            className="h-11 px-4 text-base"
            disabled={pending}
          >
            {pending ? "Checking..." : "Apply"}
          </Button>
        </div>
        <p
          id={`${id}-note`}
          role="status"
          className={cn(
            "text-[0.9375rem] empty:hidden",
            problem ? "text-destructive" : "text-muted-foreground"
          )}
        >
          {!pending && note}
        </p>
      </form>
      {others.length > 0 && (
        <ul aria-label="Codes you can use" className="flex flex-col gap-2">
          {others.map((o) => (
            <li
              key={o.code}
              className="flex items-center justify-between gap-3 rounded-lg bg-paper-free py-2 ps-3 pe-2 text-paper-free-ink"
            >
              <span className="min-w-0 text-[0.9375rem] leading-snug">
                <span className="font-bold break-words">{o.code}</span>
                <br />
                {describe(o)}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="text-foreground"
                disabled={pending}
                onClick={() => use(o.code)}
                aria-label={`Use code ${o.code}`}
              >
                Use
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
