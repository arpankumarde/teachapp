"use client"

import { useState } from "react"
import { TESTKART_WEB_URL } from "@/lib/hosts"
import { qs, teacherApi } from "@/lib/client"
import {
  Button,
  Empty,
  ErrorText,
  Field,
  Loading,
  Textarea,
  date,
  useAction,
  useLoad,
} from "@/components/dash"
import { buttonVariants } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
} from "@/components/ui/item"

export { istDate, ReasonDialog, StatusBadge, useNow } from "@/components/live"

export type LiveStatus = {
  status: "none" | "pending" | "approved" | "rejected" | "revoked"
  checklist: { key: string; label: string; done: boolean }[]
  contact: { email: string | null; mobileNumber: string | null }
  introVideoUrl: string | null
  decisionReason: string | null
  appliedAt: string | null
  decidedAt: string | null
  withdrawnAt: string | null
  pendingVideo: { url: string; sentAt: string } | null
  videoRejection: { reason: string | null; decidedAt: string | null } | null
  isOwner: boolean
}

export const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
]

export const WEEKDAYS_ISO = [
  { value: 1, label: "Mon" },
  { value: 2, label: "Tue" },
  { value: 3, label: "Wed" },
  { value: 4, label: "Thu" },
  { value: 5, label: "Fri" },
  { value: 6, label: "Sat" },
  { value: 7, label: "Sun" },
]

const IST_MS = 330 * 60000

// A datetime-local value ("2026-12-06T19:30") read as IST, to an ISO instant.
export function istLocalToIso(value: string) {
  const [d, t] = value.split("T")
  const [y, m, day] = d.split("-").map(Number)
  const [hh, mm] = t.split(":").map(Number)
  return new Date(Date.UTC(y, m - 1, day, hh, mm) - IST_MS).toISOString()
}

// An instant as a datetime-local value in IST.
export function isoToIstLocal(at: string) {
  return new Date(new Date(at).getTime() + IST_MS).toISOString().slice(0, 16)
}

export function classroomUrl(kind: "booking" | "group", id: string) {
  return `${TESTKART_WEB_URL}/mentorship/classroom/${kind}/${id}`
}

export function ClassroomLink({
  kind,
  id,
  label = "Join classroom",
}: {
  kind: "booking" | "group"
  id: string
  label?: string
}) {
  return (
    <a
      href={classroomUrl(kind, id)}
      target="_blank"
      rel="noopener noreferrer"
      className={buttonVariants({ variant: "outline", size: "sm" })}
    >
      {label}
    </a>
  )
}

type Note = {
  id: string
  studentId: number | null
  note: string
  createdAt: string
  updatedAt: string
}

// Private teacher notes on one 1:1 booking or one live course class.
export function NotesButton({
  kind,
  lessonId,
  title,
}: {
  kind: "booking" | "group"
  lessonId: string
  title: string
}) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
        Notes
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Private notes</DialogTitle>
            <DialogDescription>{title}</DialogDescription>
          </DialogHeader>
          {open && <NotesPanel kind={kind} lessonId={lessonId} />}
        </DialogContent>
      </Dialog>
    </>
  )
}

function NotesPanel({
  kind,
  lessonId,
}: {
  kind: "booking" | "group"
  lessonId: string
}) {
  const notes = useLoad(
    () =>
      teacherApi<{ notes: Note[] }>(
        "teacher/mentorship/notes/list" + qs({ kind, lessonId })
      ),
    [kind, lessonId]
  )
  const action = useAction()
  const [text, setText] = useState("")
  const [editing, setEditing] = useState<string | null>(null)

  const save = async () => {
    const ok = await action.run(() =>
      teacherApi("teacher/mentorship/notes/upsert", {
        ...(editing ? { id: editing } : {}),
        kind,
        lessonId,
        note: text.trim(),
      })
    )
    if (ok) {
      setText("")
      setEditing(null)
      notes.reload()
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {notes.loading && <Loading />}
      <ErrorText>{notes.error}</ErrorText>
      {notes.data && notes.data.notes.length === 0 && (
        <Empty>No notes yet.</Empty>
      )}
      <ItemGroup>
        {notes.data?.notes.map((n) => (
          <Item key={n.id} variant="outline" size="sm">
            <ItemContent>
              <p className="whitespace-pre-wrap">{n.note}</p>
              <ItemDescription>{date(n.updatedAt)}</ItemDescription>
            </ItemContent>
            <ItemActions>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setEditing(n.id)
                  setText(n.note)
                }}
              >
                Edit
              </Button>
            </ItemActions>
          </Item>
        ))}
      </ItemGroup>
      <Field label={editing ? "Edit note" : "New note"}>
        <Textarea
          rows={3}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </Field>
      <div className="flex gap-2">
        <Button size="sm" disabled={action.busy || !text.trim()} onClick={save}>
          {editing ? "Save note" : "Add note"}
        </Button>
        {editing && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setEditing(null)
              setText("")
            }}
          >
            Cancel edit
          </Button>
        )}
      </div>
      <ErrorText>{action.error}</ErrorText>
    </div>
  )
}
