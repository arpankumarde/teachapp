"use client"

import { useActionState, useEffect, useRef } from "react"
import { buy, type BuyState } from "@/app/actions"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"

export function BuyButton({
  kind,
  slug,
  label,
}: {
  kind: string
  slug: string
  label: string
}) {
  const [state, action, pending] = useActionState<BuyState, FormData>(buy, {
    status: "idle",
  })
  const payForm = useRef<HTMLFormElement>(null)

  useEffect(() => {
    if (state.status === "pay") payForm.current?.submit()
  }, [state])

  return (
    <div className="flex flex-col gap-3">
      <form action={action}>
        <input type="hidden" name="kind" value={kind} />
        <input type="hidden" name="slug" value={slug} />
        <Button
          type="submit"
          size="lg"
          className="h-12 w-full text-base"
          disabled={pending || state.status === "pay"}
        >
          {pending
            ? "Please wait..."
            : state.status === "pay"
              ? "Opening payment..."
              : label}
        </Button>
      </form>

      {state.status === "done" && (
        <Alert>
          <AlertDescription>{state.message}</AlertDescription>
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
                  <Button type="submit" variant="outline" disabled={pending}>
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
