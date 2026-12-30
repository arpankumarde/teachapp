"use client"

import { useRouter } from "next/navigation"
import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  useState,
} from "react"
import { pay, type PayState } from "@/app/checkout/actions"
import { useBuyerDetails } from "@/components/buyer-details"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { payInPopup } from "@/lib/cashfree"
import { returnPath, type CheckoutFrom } from "@/lib/checkout"
import { rupees } from "@/lib/product"

export function PayButton({
  from,
  items,
  code,
  total,
  signedIn,
}: {
  from: CheckoutFrom
  items: string
  code: string | null
  // Null when the final price is only known after signing in.
  total: number | null
  signedIn: boolean
}) {
  const [state, action, pending] = useActionState<PayState, FormData>(pay, {
    status: "idle",
  })
  const router = useRouter()
  const details = useBuyerDetails()
  const payForm = useRef<HTMLFormElement>(null)
  const handled = useRef<PayState | null>(null)
  const [checking, setChecking] = useState(false)
  // The payment whose page the student came back from, and why it stopped.
  const [left, setLeft] = useState<{ from: PayState; error?: string } | null>(
    null
  )

  useEffect(() => {
    if (handled.current === state) return
    handled.current = state
    if (state.status === "payu") payForm.current?.submit()
    // The price or the code may have changed since this page was drawn.
    if (state.status === "error") router.refresh()
    if (state.status === "cashfree") {
      payInPopup(state.session).then(
        () =>
          router.push(
            returnPath(from, { order: String(state.session.orderId) })
          ),
        (e) =>
          setLeft({
            from: state,
            error:
              e instanceof Error ? e.message : "The payment was not completed.",
          })
      )
    }
  }, [state, from, router])

  // Back from the payment page can restore this page as it was, with the button disabled.
  useEffect(() => {
    const restored = (e: PageTransitionEvent) => {
      if (e.persisted) setLeft({ from: state })
    }
    window.addEventListener("pageshow", restored)
    return () => window.removeEventListener("pageshow", restored)
  }, [state])

  const opening =
    (state.status === "payu" || state.status === "cashfree") &&
    left?.from !== state
  const error =
    state.status === "error"
      ? state.message
      : left?.from === state
        ? left.error
        : undefined
  const busy = pending || checking || opening

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    if (total === 0 && signedIn) return
    e.preventDefault()
    // Read now: signing in redraws this page, and the student agreed to the total they saw.
    // Testkart refuses the order if it costs this account more.
    const form = new FormData(e.currentTarget)
    setChecking(true)
    const ready = await details.ensure({ signedIn })
    setChecking(false)
    // Without a total there was nothing to agree to: the redrawn page now shows it.
    if (ready && total !== null) startTransition(() => action(form))
  }

  return (
    <div className="flex flex-col gap-3">
      <form action={action} onSubmit={submit}>
        {from !== "cart" && (
          <>
            <input type="hidden" name="kind" value={from.kind} />
            <input type="hidden" name="slug" value={from.slug} />
            <input type="hidden" name="plan" value={from.plan ?? ""} />
          </>
        )}
        <input type="hidden" name="items" value={items} />
        <input type="hidden" name="code" value={code ?? ""} />
        <input type="hidden" name="total" value={total ?? ""} />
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
              : total === null
                ? "Continue to checkout"
                : total === 0
                  ? "Get it free"
                  : `Pay ${rupees(total)}`}
        </Button>
      </form>
      {details.dialog}

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {state.status === "payu" && (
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
