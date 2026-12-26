"use client"

import { Star } from "lucide-react"
import { useSearchParams } from "next/navigation"
import { useId, useState } from "react"
import { submitReview } from "@/app/reviews/actions"
import { Button, ErrorText, Field, Input, Textarea } from "@/components/dash"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { KIND_NOUN } from "@/lib/product"
import { MAX_REVIEW, type ReviewKind } from "@/lib/review-input"
import { cn } from "@/lib/utils"

const WORDS = ["", "Poor", "Fair", "Good", "Very good", "Excellent"]

// The student's earlier review. Testkart does not send back the rating of a test series.
export type Given = { rating: number | null; text: string | null }

export type ReviewProps = {
  kind: ReviewKind
  id: number
  title: string
  given: Given | null
}

// The store's product page links here with ?review=1 to open the form straight away.
export function ReviewButton(props: ReviewProps) {
  const [open, setOpen] = useState(useSearchParams().get("review") === "1")
  const [given, setGiven] = useState(props.given)
  const [thanks, setThanks] = useState(false)

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <Button
        variant="outline"
        onClick={() => {
          setThanks(false)
          setOpen(true)
        }}
      >
        <Star aria-hidden />
        {given ? "Edit your review" : "Write a review"}
      </Button>
      <p role="status" className="text-base empty:hidden">
        {thanks && "Thank you. Your review is on the store."}
      </p>
      {open && (
        <ReviewDialog
          {...props}
          given={given}
          onClose={() => setOpen(false)}
          onSaved={(saved) => {
            setGiven(saved)
            setThanks(true)
            setOpen(false)
          }}
        />
      )}
    </div>
  )
}

function ReviewDialog({
  kind,
  id,
  title,
  given,
  onClose,
  onSaved,
}: ReviewProps & { onClose: () => void; onSaved: (g: Given) => void }) {
  const [rating, setRating] = useState(given?.rating ?? 0)
  const [text, setText] = useState(given?.text ?? "")
  const [needsName, setNeedsName] = useState(false)
  const [name, setName] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(rating ? null : "Pick a rating first.")
    if (!rating) return
    setSaving(true)
    const res = await submitReview({
      kind,
      id,
      rating,
      text,
      ...(needsName && { name }),
    }).catch(() => ({ error: "Could not save. Please try again." }))
    setSaving(false)
    if ("ok" in res) onSaved({ rating, text: text.trim() || null })
    else if ("needsName" in res) setNeedsName(true)
    else setError(res.error)
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !saving && onClose()}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="pe-8 text-xl leading-tight font-bold">
            {given
              ? "Edit your review"
              : `Rate ${kind === "notes" ? "these" : "this"} ${KIND_NOUN[kind]}`}
          </DialogTitle>
          <DialogDescription className="text-base">
            {title}
            {given && !given.rating && ". This replaces your earlier review."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={save} noValidate className="flex flex-col gap-5">
          <StarInput value={rating} disabled={saving} onChange={setRating} />
          <Field
            label="Your review (optional)"
            hint="Other students see it with your name."
          >
            <Textarea
              name="review"
              className="max-h-60 text-base md:text-base"
              maxLength={MAX_REVIEW}
              value={text}
              disabled={saving}
              onChange={(e) => setText(e.target.value)}
            />
          </Field>
          {needsName && (
            <Field label="Your full name" hint="Add it once to post reviews.">
              <Input
                name="name"
                autoComplete="name"
                autoFocus
                maxLength={100}
                value={name}
                disabled={saving}
                onChange={(e) => setName(e.target.value)}
              />
            </Field>
          )}
          <ErrorText>{error}</ErrorText>
          <Button
            type="submit"
            size="lg"
            className="h-12 w-full text-base"
            disabled={saving}
          >
            {saving ? "Saving..." : given ? "Update review" : "Post review"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function StarInput({
  value,
  disabled,
  onChange,
}: {
  value: number
  disabled: boolean
  onChange: (n: number) => void
}) {
  const name = useId()
  return (
    <fieldset disabled={disabled}>
      <legend className="sr-only">Your rating</legend>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <div className="-ms-1.5 flex">
          {[1, 2, 3, 4, 5].map((n) => (
            <label
              key={n}
              className="cursor-pointer rounded-md p-1.5 has-focus-visible:ring-3 has-focus-visible:ring-ring"
            >
              <input
                type="radio"
                name={name}
                value={n}
                checked={value === n}
                onChange={() => onChange(n)}
                className="sr-only"
              />
              <Star
                aria-hidden
                className={cn(
                  "size-8",
                  n <= value
                    ? "fill-star text-star"
                    : "fill-transparent text-input"
                )}
              />
              <span className="sr-only">
                {n} of 5, {WORDS[n]}
              </span>
            </label>
          ))}
        </div>
        <span className="text-base font-semibold" aria-hidden>
          {WORDS[value] || "Tap a star"}
        </span>
      </div>
    </fieldset>
  )
}
