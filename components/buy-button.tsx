"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  useState,
} from "react"
import { buy, type BuyState } from "@/app/actions"
import { useBuyerDetails } from "@/components/buyer-details"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button, buttonVariants } from "@/components/ui/button"
import { payInPopup } from "@/lib/cashfree"
import { cn } from "@/lib/utils"

export function BuyButton({
  kind,
  slug,
  label,
  paid,
}: {
  kind: string
  slug: string
  label: string
  paid: boolean
}) {
  const [state, action, pending] = useActionState<BuyState, FormData>(buy, {
    status: "idle",
  })
  const router = useRouter()
  const details = useBuyerDetails()
  const payForm = useRef<HTMLFormElement>(null)
  const opened = useRef<BuyState | null>(null)
  const [checking, setChecking] = useState(false)
  // The purchase whose payment page the student came back from, and why it stopped.
  const [left, setLeft] = useState<{ from: BuyState; error?: string } | null>(
    null
  )

  useEffect(() => {
    if (opened.current === state) return
    if (state.status === "pay") {
      opened.current = state
      payForm.current?.submit()
    }
    if (state.status === "cashfree") {
      opened.current = state
      payInPopup(state.session).then(
        () =>
          router.push(
            `/checkout/return?${new URLSearchParams({
              kind,
              slug,
              order: String(state.session.orderId),
            })}`
          ),
        (e) =>
          setLeft({
            from: state,
            error:
              e instanceof Error ? e.message : "The payment was not completed.",
          })
      )
    }
  }, [state, kind, slug, router])

  // Back from the payment page can restore this page as it was, with the button disabled.
  useEffect(() => {
    const restored = (e: PageTransitionEvent) => {
      if (e.persisted) setLeft({ from: state })
    }
    window.addEventListener("pageshow", restored)
    return () => window.removeEventListener("pageshow", restored)
  }, [state])

  const opening =
    (state.status === "pay" || state.status === "cashfree") &&
    left?.from !== state
  const popupError = left?.from === state ? left.error : undefined
  const busy = pending || checking || opening

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    if (!paid) return
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setChecking(true)
    const ready = await details.ensure()
    setChecking(false)
    if (ready) startTransition(() => action(form))
  }

  if (state.status === "done")
    return (
      <div className="flex flex-col gap-3">
        <Alert>
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
        <Link
          href={state.href}
          className={cn(
            buttonVariants({ size: "lg" }),
            "h-12 w-full text-base"
          )}
        >
          Open it now
        </Link>
      </div>
    )

  return (
    <div className="flex flex-col gap-3">
      <form action={action} onSubmit={submit}>
        <input type="hidden" name="kind" value={kind} />
        <input type="hidden" name="slug" value={slug} />
        <Button
          type="submit"
          size="lg"
          className="h-12 w-full text-base"
          disabled={busy}
        >
          {pending || checking
            ? "Please wait..."
            : opening
              ? "Opening payment..."
              : label}
        </Button>
      </form>
      {details.dialog}

      {popupError && (
        <Alert variant="destructive">
          <AlertDescription>{popupError}</AlertDescription>
        </Alert>
      )}

      {state.status === "error" && (
        <Alert variant="destructive">
          <AlertDescription className="flex flex-col gap-2">
            <p>{state.message}</p>
            {state.cartConflict && (
              <>
                <ul className="list-disc pl-5">
                  {state.cartConflict.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
                <form action={action}>
                  <input type="hidden" name="kind" value={kind} />
                  <input type="hidden" name="slug" value={slug} />
                  <input type="hidden" name="clearCart" value="1" />
                  <Button type="submit" variant="outline" disabled={busy}>
                    Remove them and pay
                  </Button>
                </form>
              </>
            )}
          </AlertDescription>
        </Alert>
      )}

      {state.status === "pay" && (
        <form
          ref={payForm}
          method="POST"
          action={state.payu.payuUrl}
          className="hidden"
        >
          {Object.entries(state.payu)
            .filter(([k]) => k !== "payuUrl")
            .map(([k, v]) => (
              <input key={k} type="hidden" name={k} value={String(v ?? "")} />
            ))}
        </form>
      )}
    </div>
  )
}
