"use client"

import { useState } from "react"
import {
  Button,
  ErrorText,
  Field,
  Textarea,
  useAction,
} from "@/components/dash"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { studentApi } from "@/lib/client"
import { useScope } from "../_lib/scope"
import { useGuard } from "../_lib/student"
import type { Purchase } from "../_lib/types"

const MAX_MESSAGE = 500

// Shown with notes whose teacher keeps downloads off: the student can ask for them.
export function DownloadRequest({
  productId,
  status: initial,
}: {
  productId: number
  status: Purchase["downloadRequestStatus"]
}) {
  const { teacherName } = useScope()
  const guard = useGuard()
  const action = useAction()
  const [status, setStatus] = useState(initial)
  const [open, setOpen] = useState(false)
  const [message, setMessage] = useState("")

  async function send(e: React.FormEvent) {
    e.preventDefault()
    const res = await action.run(() =>
      guard(() =>
        studentApi<{ status: "pending" }>("student/shop/download-request", {
          productId,
          ...(message.trim() ? { message: message.trim() } : {}),
        })
      )
    )
    if (!res) return
    setStatus(res.status)
    setOpen(false)
  }

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <p role="status" className="text-base">
        {status === "pending"
          ? `You asked ${teacherName} to allow downloads. Until then, read these notes here.`
          : "These notes are read online only."}
      </p>
      {status !== "pending" && (
        <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
          Request download
        </Button>
      )}
      <Dialog open={open} onOpenChange={(o) => !action.busy && setOpen(o)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="pe-8 text-xl leading-tight font-bold">
              Request download
            </DialogTitle>
            <DialogDescription className="text-base">
              {status === "declined" && "Your last request was declined. "}
              {teacherName} has turned off downloads for these notes. If they
              agree, downloads turn on for every student who has them.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={send} className="flex flex-col gap-4">
            <Field label="Why do you need a copy? (optional)">
              <Textarea
                name="message"
                className="max-h-60 text-base md:text-base"
                maxLength={MAX_MESSAGE}
                value={message}
                disabled={action.busy}
                onChange={(e) => setMessage(e.target.value)}
              />
            </Field>
            <ErrorText>{action.error}</ErrorText>
            <Button type="submit" size="lg" disabled={action.busy}>
              {action.busy ? "Sending..." : "Send request"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
