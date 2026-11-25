"use client"

import { useState } from "react"
import { qs, teacherApi } from "@/lib/client"
import {
  Button,
  ConfirmButton,
  ErrorText,
  Field,
  Input,
  Loading,
  Section,
  Table,
  money,
  useAction,
  useLoad,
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
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { toast } from "@/components/ui/toast"
import {
  ClassroomLink,
  NotesButton,
  ReasonDialog,
  StatusBadge,
  istDate,
  useNow,
  istLocalToIso,
} from "./shared"

type Booking = {
  id: string
  status: string
  scheduledAt: string
  durationMinutes: number
  amountPaid: number
  sessionTitle: string
  isTrial: boolean
  studentId: number
  studentName: string
  cancellationReason: string | null
  kind: "trial" | "package" | "single"
  packageId: string | null
  noShowParty: string | null
}

type Filter = "upcoming" | "past" | "cancelled" | "all"

const KIND_LABEL = { trial: "Trial", package: "Package", single: "Single" }

export function BookingsSection() {
  const [filter, setFilter] = useState<Filter>("upcoming")
  const list = useLoad(
    () =>
      teacherApi<{ bookings: Booking[] }>(
        "mentorship/bookings/list" + qs({ filter, limit: 200 })
      ),
    [filter]
  )
  const action = useAction()
  const [cancelling, setCancelling] = useState<Booking | null>(null)
  const [moving, setMoving] = useState<Booking | null>(null)
  const now = useNow()

  const complete = async (b: Booking, outcome: "completed" | "no_show") => {
    const res = await action.run(() =>
      teacherApi<{ changed: boolean }>("mentorship/classroom/complete", {
        kind: "booking",
        id: b.id,
        outcome,
      })
    )
    if (res) {
      toast.add({
        title: !res.changed
          ? "This class was already closed"
          : outcome === "no_show"
            ? "Marked a learner no-show"
            : "Marked completed",
      })
      list.reload()
    }
  }

  return (
    <Section title="1:1 bookings">
      <p className="text-sm text-muted-foreground">
        Sessions students booked with you. Times are in IST. The classroom opens
        on testkart.in in a new tab.
      </p>
      <Tabs value={filter} onValueChange={(v) => setFilter(v as Filter)}>
        <TabsList>
          <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
          <TabsTrigger value="past">Past</TabsTrigger>
          <TabsTrigger value="cancelled">Cancelled</TabsTrigger>
          <TabsTrigger value="all">All</TabsTrigger>
        </TabsList>
      </Tabs>
      {list.loading && <Loading />}
      <ErrorText>{list.error}</ErrorText>
      <ErrorText>{action.error}</ErrorText>
      {list.data && (
        <Table
          rows={list.data.bookings}
          rowKey={(b) => b.id}
          empty="No sessions here."
          columns={[
            { label: "When", render: (b) => istDate(b.scheduledAt) },
            { label: "Student", render: (b) => b.studentName },
            {
              label: "Session",
              render: (b) => (
                <div className="flex flex-col gap-1">
                  <Badge variant="outline">{KIND_LABEL[b.kind]}</Badge>
                  <span>{b.durationMinutes} min</span>
                </div>
              ),
            },
            { label: "Paid", render: (b) => money(b.amountPaid) },
            {
              label: "Status",
              render: (b) => (
                <div className="flex flex-col gap-1">
                  <StatusBadge status={b.status} />
                  {b.status === "no_show" && b.noShowParty && (
                    <span className="text-xs">
                      {b.noShowParty === "teacher"
                        ? "You were absent"
                        : "Learner absent"}
                    </span>
                  )}
                  {b.cancellationReason && (
                    <span className="text-xs">{b.cancellationReason}</span>
                  )}
                </div>
              ),
            },
            {
              label: "Actions",
              render: (b) => {
                const start = new Date(b.scheduledAt).getTime()
                const end = start + b.durationMinutes * 60000
                const scheduled = b.status === "scheduled"
                return (
                  <div className="flex flex-wrap gap-2">
                    {scheduled && end > now && (
                      <ClassroomLink kind="booking" id={b.id} />
                    )}
                    {scheduled && start > now && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setMoving(b)}
                      >
                        Reschedule
                      </Button>
                    )}
                    {scheduled && start <= now && (
                      <>
                        <Button
                          size="sm"
                          disabled={action.busy}
                          onClick={() => complete(b, "completed")}
                        >
                          Mark completed
                        </Button>
                        <ConfirmButton
                          disabled={action.busy}
                          message={`Mark ${b.studentName} as not attended? A learner who does not attend is charged.`}
                          onConfirm={() => complete(b, "no_show")}
                        >
                          Learner no-show
                        </ConfirmButton>
                      </>
                    )}
                    {scheduled && (
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => setCancelling(b)}
                      >
                        Cancel
                      </Button>
                    )}
                    {!scheduled && b.status !== "cancelled" && (
                      <ClassroomLink
                        kind="booking"
                        id={b.id}
                        label="Chat and board"
                      />
                    )}
                    <NotesButton
                      kind="booking"
                      lessonId={b.id}
                      title={`${b.studentName}, ${istDate(b.scheduledAt)}`}
                    />
                  </div>
                )
              },
            },
          ]}
        />
      )}

      <ReasonDialog
        open={!!cancelling}
        onOpenChange={(o) => !o && setCancelling(null)}
        title={`Cancel the session with ${cancelling?.studentName ?? ""}?`}
        description="The student is told by email. Any refund or credit follows the booking's payment rules."
        confirmLabel="Cancel session"
        onConfirm={async (reason) => {
          if (!cancelling) return null
          const res = await teacherApi("mentorship/bookings/cancel", {
            bookingId: cancelling.id,
            reason,
          })
          toast.add({ title: "Session cancelled" })
          list.reload()
          return res
        }}
      />
      <RescheduleDialog
        booking={moving}
        onClose={() => setMoving(null)}
        onDone={list.reload}
      />
    </Section>
  )
}

function RescheduleDialog({
  booking,
  onClose,
  onDone,
}: {
  booking: Booking | null
  onClose: () => void
  onDone: () => void
}) {
  const action = useAction()
  const [when, setWhen] = useState("")

  return (
    <Dialog
      open={!!booking}
      onOpenChange={(o) => {
        if (!o) {
          setWhen("")
          action.setError(null)
          onClose()
        }
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            Reschedule the session with {booking?.studentName}
          </DialogTitle>
          <DialogDescription>
            Pick a new time (IST) within your available hours. Both of you get
            an email.
          </DialogDescription>
        </DialogHeader>
        <Field label="New start time (IST)">
          <Input
            type="datetime-local"
            value={when}
            onChange={(e) => setWhen(e.target.value)}
          />
        </Field>
        <ErrorText>{action.error}</ErrorText>
        <DialogFooter>
          <Button
            disabled={action.busy || !when}
            onClick={async () => {
              if (!booking) return
              const ok = await action.run(() =>
                teacherApi("mentorship/bookings/reschedule", {
                  bookingId: booking.id,
                  newStartTime: istLocalToIso(when),
                })
              )
              if (ok) {
                toast.add({ title: "Session rescheduled" })
                setWhen("")
                onClose()
                onDone()
              }
            }}
          >
            {action.busy ? "Saving..." : "Reschedule"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

type Pkg = {
  id: string
  status: "active" | "past_due"
  studentName: string
  classesPerWeek: number
  classMinutes: number
  pricePerClass: number
  cycleEndsAt: string | null
  autoRenew: boolean
  upcomingCount: number
  heldCount: number
}

export function PackagesSection() {
  const list = useLoad(() =>
    teacherApi<{ packages: Pkg[] }>("teacher/mentorship/packages")
  )
  return (
    <Section title="Students on packages">
      <p className="text-sm text-muted-foreground">
        Four-week packages students bought with you. Students manage their own
        package; this list is read-only.
      </p>
      {list.loading && <Loading />}
      <ErrorText>{list.error}</ErrorText>
      {list.data && (
        <Table
          rows={list.data.packages}
          rowKey={(p) => p.id}
          empty="No students on packages yet."
          columns={[
            { label: "Student", render: (p) => p.studentName },
            {
              label: "Plan",
              render: (p) =>
                `${p.classesPerWeek} a week, ${p.classMinutes} min, ${money(p.pricePerClass)} a class`,
            },
            {
              label: "Classes",
              render: (p) => `${p.upcomingCount} booked, ${p.heldCount} done`,
            },
            {
              label: "Cycle",
              render: (p) =>
                p.cycleEndsAt
                  ? `${p.autoRenew ? "Renews" : "Ends"} ${istDate(p.cycleEndsAt)}`
                  : "-",
            },
            {
              label: "Status",
              render: (p) => <StatusBadge status={p.status} />,
            },
          ]}
        />
      )}
    </Section>
  )
}
