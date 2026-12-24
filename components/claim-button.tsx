"use client"

import Link from "next/link"
import { useActionState } from "react"
import { claimFree, type ClaimState } from "@/app/actions"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button, buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export function ClaimButton({
  kind,
  slug,
  label,
}: {
  kind: string
  slug: string
  label: string
}) {
  const [state, action, pending] = useActionState<ClaimState, FormData>(
    claimFree,
    { status: "idle" }
  )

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
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="slug" value={slug} />
      <Button
        type="submit"
        size="lg"
        className="h-12 w-full text-base"
        disabled={pending}
      >
        {pending ? "Please wait..." : label}
      </Button>
      {state.status === "error" && (
        <Alert variant="destructive">
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
      )}
    </form>
  )
}
