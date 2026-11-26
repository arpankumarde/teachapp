"use client"

import { useEffect, useState } from "react"
import {
  Button,
  ErrorText,
  Field,
  Textarea,
  useAction,
} from "@/components/dash"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

// Live class pieces shared by the teacher dashboard and the student pages.

// The current time, refreshed every minute.
export function useNow() {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 60000)
    return () => window.clearInterval(t)
  }, [])
  return now
}

export function istDate(at: string | Date | null | undefined) {
  if (!at) return "-"
  return new Date(at).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short",
  })
}

const GOOD = ["approved", "published", "completed", "active", "enrolled"]
const BAD = [
  "missed",
  "rejected",
  "revoked",
  "cancelled",
  "no_show",
  "past_due",
  "refunded",
  "removed",
  "failed",
]

export function StatusBadge({ status }: { status: string }) {
  const variant = GOOD.includes(status)
    ? "default"
    : BAD.includes(status)
      ? "destructive"
      : "secondary"
  return (
    <Badge variant={variant} className="capitalize">
      {status.replace(/_/g, " ")}
    </Badge>
  )
}

// Asks for a reason (min 3 characters unless optional, or `minLength`) before a cancel-type action.
export function ReasonDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  optional,
  minLength = 3,
  label,
  destructive = true,
  onConfirm,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: React.ReactNode
  confirmLabel: string
  optional?: boolean
  minLength?: number
  label?: string
  destructive?: boolean
  onConfirm: (reason: string) => Promise<unknown>
}) {
  const action = useAction()
  const [reason, setReason] = useState("")
  const valid = optional || reason.trim().length >= minLength

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) {
          setReason("")
          action.setError(null)
        }
        onOpenChange(o)
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        <Field label={label ?? (optional ? "Reason (optional)" : "Reason")}>
          <Textarea
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </Field>
        <ErrorText>{action.error}</ErrorText>
        <DialogFooter>
          <Button
            variant={destructive ? "destructive" : "default"}
            disabled={action.busy || !valid}
            onClick={async () => {
              const ok = await action.run(() => onConfirm(reason.trim()))
              if (ok !== null) {
                setReason("")
                onOpenChange(false)
              }
            }}
          >
            {action.busy ? "Saving..." : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
