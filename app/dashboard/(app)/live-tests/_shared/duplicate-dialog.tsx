"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button, ErrorText, Field, Input, useAction } from "@/components/dash"
import { teacherApi } from "@/lib/client"
import { fromLocalInput, notify } from "./content"

export function DuplicateLiveTestDialog({
  test,
  onClose,
}: {
  test: { id: number; title: string } | null
  onClose: () => void
}) {
  const router = useRouter()
  const act = useAction()
  const [startTime, setStartTime] = useState("")
  const [endTime, setEndTime] = useState("")
  const [deadline, setDeadline] = useState("")

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!test) return
    const res = await act.run(() =>
      teacherApi<{ id: number }>("teacher/live-tests/duplicate", {
        liveTestId: test.id,
        startTime: fromLocalInput(startTime),
        endTime: fromLocalInput(endTime),
        registrationDeadline: fromLocalInput(deadline),
      })
    )
    if (res) {
      notify("Live test duplicated", "The copy is a draft with the same paper.")
      onClose()
      router.push(`/dashboard/live-tests/${res.id}`)
    }
  }

  return (
    <Dialog open={!!test} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Duplicate live test</DialogTitle>
          <DialogDescription>
            Copies &quot;{test?.title}&quot; with a new schedule.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="flex flex-col gap-3">
          <Field label="Start time">
            <Input
              type="datetime-local"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
            />
          </Field>
          <Field label="End time">
            <Input
              type="datetime-local"
              required
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
            />
          </Field>
          <Field label="Registration deadline">
            <Input
              type="datetime-local"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
            />
          </Field>
          <ErrorText>{act.error}</ErrorText>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={act.busy}>
              Duplicate
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
