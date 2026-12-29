"use client"

import { useRouter } from "next/navigation"
import { useActionState, useEffect, useState } from "react"
import { joinTest } from "@/app/events/actions"
import { attemptHref } from "@/app/learn/_lib/attempt"
import { useGuard } from "@/app/learn/_lib/student"
import { useAction } from "@/components/dash"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { studentApi } from "@/lib/client"

const BUTTON = "h-12 w-full text-base font-bold"

function Problem({ children }: { children: string | null | undefined }) {
  return children ? (
    <Alert variant="destructive">
      <AlertDescription>{children}</AlertDescription>
    </Alert>
  ) : null
}

// Shown when a student is registered for the event but not yet in its live test.
export function JoinTest({ eventSlug }: { eventSlug: string }) {
  const [state, action, joining] = useActionState(
    joinTest.bind(null, eventSlug),
    {}
  )
  return (
    <form action={action} className="flex flex-col gap-3">
      <Button type="submit" size="lg" className={BUTTON} disabled={joining}>
        {joining ? "Joining..." : "Join the test"}
      </Button>
      <Problem>{state.error}</Problem>
    </form>
  )
}

// Opens the paper. Before the start it waits, and turns into the button by itself.
export function StartTest({
  slug,
  itemId,
  minutes,
  opensInMs,
  attempt,
}: {
  slug: string
  itemId: number
  minutes: number
  opensInMs: number
  attempt: { attemptId: number; startedAt: string | null } | null
}) {
  const router = useRouter()
  const guard = useGuard()
  const { busy, error, run } = useAction()
  const [open, setOpen] = useState(opensInMs <= 0)

  // Checked every second, not with one long timer, so it is still right after the device slept.
  useEffect(() => {
    if (open) return
    const opensAt = Date.now() + opensInMs
    const timer = window.setInterval(() => {
      if (Date.now() >= opensAt) setOpen(true)
    }, 1000)
    return () => window.clearInterval(timer)
  }, [open, opensInMs])

  async function start() {
    const paper =
      attempt ??
      (await run(() =>
        guard(() =>
          studentApi<{ attemptId: number; startedAt: string }>(
            "student/test-item/start-attempt",
            { testItemId: itemId }
          )
        )
      ))
    if (paper)
      router.push(
        attemptHref(paper.attemptId, {
          item: itemId,
          started: paper.startedAt,
          live: slug,
          duration: minutes,
        })
      )
  }

  return (
    <div className="flex flex-col gap-3">
      <Button
        size="lg"
        className={BUTTON}
        disabled={!open || busy}
        onClick={start}
      >
        {busy ? "Starting..." : attempt ? "Continue the test" : "Start test"}
      </Button>
      <p role="status" className="text-center text-sm text-muted-foreground">
        {attempt
          ? "Your test is open and its time is running."
          : open
            ? "You get one attempt. The time runs from when you start."
            : "This button opens at the start time."}
      </p>
      <Problem>{error}</Problem>
    </div>
  )
}
