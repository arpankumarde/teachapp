"use client"

import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useEffect, useState } from "react"
import {
  Button,
  Checkbox,
  ConfirmButton,
  Empty,
  ErrorText,
  Field,
  LinkButton,
  Loading,
  PageTitle,
  Section,
  Select,
  money,
  useAction,
} from "@/components/dash"
import { ReasonDialog, StatusBadge, istDate, useNow } from "@/components/live"
import { SlotPicker } from "@/components/slot-picker"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from "@/components/ui/item"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { toast } from "@/components/ui/toast"
import { payInPopup, takePending, type CheckoutSession } from "@/lib/cashfree"
import { qs, studentApi } from "@/lib/client"
import { FREE_CHANGE_HOURS } from "@/lib/live"
import { useScope } from "../_lib/scope"
import { useGuard, useStudentLoad } from "../_lib/student"

type BookingRow = {
  id: string
  status: string
  scheduledAt: string
  durationMinutes: number
  amountPaid: number
  sessionTitle: string
  isTrial: boolean
  teacherId: number
  kind: "trial" | "package" | "single"
  packageId: string | null
  freeChange: boolean
  canReport: boolean
  issue: { reportedAt: string; resolution: string | null } | null
  noShowParty: string | null
  cancellationReason: string | null
}

type PackageView = {
  id: string
  status: "active" | "past_due"
  teacher: { id: number; displayName: string }
  classesPerWeek: number
  nextClassesPerWeek: number | null
  maxClassesPerWeek: number
  classMinutes: number
  pricePerClass: number
  autoRenew: boolean
  autopayActive: boolean
  cycle: {
    number: number
    startsAt: string
    endsAt: string
    amount: number
  } | null
  renewal: {
    number: number
    status: "pending" | "failed"
    startsAt: string
    amount: number
    failureReason: string | null
    graceUntil: string | null
  } | null
  waitingCredits: { id: string; amount: number }[]
  heldCount: number
}

type Packages = {
  balance: number
  packages: PackageView[]
  trialFollowUps: { bookingId: string; teacherId: number; classAt: string }[]
}

type Data = { packages: Packages; bookings: BookingRow[] }

type Tab = "upcoming" | "past" | "cancelled"

// Checks a payment that left the page (a trial paid by redirect, or package autopay),
// since Cashfree sends those back to testkart.in rather than here.
function usePendingCheck(onDone: () => void) {
  const [message, setMessage] = useState<string | null>(null)
  useEffect(() => {
    const pending = takePending()
    if (!pending) return
    const check =
      pending.kind === "order"
        ? studentApi<{ orderStatus: string; message: string }>(
            "payment/cashfree/verify",
            { orderId: pending.id }
          ).then((r) =>
            r.orderStatus === "completed"
              ? "Your trial class is booked."
              : r.message
          )
        : studentApi<{ status: string; message: string }>(
            "mentorship/packages/verify",
            { packageId: pending.id }
          ).then((r) =>
            r.status === "active"
              ? r.message || "Your package is active."
              : r.message
          )
    check
      .then((m) => {
        if (m) setMessage(m)
        onDone()
      })
      .catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return message
}

export default function ClassesPage() {
  const scope = useScope()
  const now = useNow()
  const booked = useSearchParams().get("booked") === "1"
  const [tab, setTab] = useState<Tab>("upcoming")

  const data = useStudentLoad<Data>(async () => {
    const [packages, list] = await Promise.all([
      studentApi<Packages>("mentorship/packages/list"),
      studentApi<{ bookings: BookingRow[] }>(
        "mentorship/bookings/list" + qs({ filter: "all", limit: 200 })
      ),
    ])
    return {
      packages,
      bookings: list.bookings.filter((b) => b.teacherId === scope.teacherId),
    }
  }, [scope.teacherId])
  const notice = usePendingCheck(data.reload)

  if (data.loading && !data.data) return <Loading />
  if (data.error) return <ErrorText>{data.error}</ErrorText>
  if (!data.data) return null

  const { packages, bookings } = data.data
  const mine = packages.packages.filter((p) => p.teacher.id === scope.teacherId)
  const followUp =
    !mine.length &&
    packages.trialFollowUps.some((f) => f.teacherId === scope.teacherId)

  const ended = (b: BookingRow) =>
    new Date(b.scheduledAt).getTime() + b.durationMinutes * 60000 < now
  const rows = bookings.filter((b) =>
    tab === "cancelled"
      ? b.status === "cancelled"
      : tab === "upcoming"
        ? b.status === "scheduled" && !ended(b)
        : b.status !== "cancelled" && (b.status !== "scheduled" || ended(b))
  )
  if (tab === "upcoming") {
    rows.sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt))
  }

  return (
    <div className="flex flex-col gap-4">
      <PageTitle
        actions={
          <Link href="/one-on-one" className={buttonVariants({ size: "sm" })}>
            Book a class
          </Link>
        }
      >
        My 1:1 classes
      </PageTitle>

      {(booked || notice) && (
        <Alert>
          <AlertDescription>
            {notice ??
              "Your class is booked. You can join it here 10 minutes before it starts."}
          </AlertDescription>
        </Alert>
      )}

      {followUp && (
        <Alert>
          <AlertDescription className="flex flex-wrap items-center gap-3">
            <span className="me-auto">
              You have had your trial with {scope.teacherName}. Keep going with
              a monthly package.
            </span>
            <Link href="/one-on-one" className={buttonVariants({ size: "sm" })}>
              Choose a package
            </Link>
          </AlertDescription>
        </Alert>
      )}

      {mine.map((p) => (
        <PackageCard key={p.id} pkg={p} reload={data.reload} />
      ))}

      {packages.balance > 0 && (
        <p className="text-sm text-muted-foreground">
          Live class balance: {money(packages.balance)}. It is used first on
          your next trial or package payment.
        </p>
      )}

      <Section title="Classes">
        <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)}>
          <TabsList>
            <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
            <TabsTrigger value="past">Past</TabsTrigger>
            <TabsTrigger value="cancelled">Cancelled</TabsTrigger>
          </TabsList>
        </Tabs>
        {rows.length === 0 ? (
          <Empty>
            {tab === "upcoming" ? "No classes coming up." : "Nothing here yet."}
          </Empty>
        ) : (
          <ItemGroup className="gap-2">
            {rows.map((b) => (
              <BookingItem
                key={b.id}
                booking={b}
                upcoming={tab === "upcoming"}
                now={now}
                reload={data.reload}
              />
            ))}
          </ItemGroup>
        )}
      </Section>
    </div>
  )
}

const JOIN_OPENS_MS = 10 * 60000

function BookingItem({
  booking: b,
  upcoming,
  now,
  reload,
}: {
  booking: BookingRow
  upcoming: boolean
  now: number
  reload: () => void
}) {
  const guard = useGuard()
  const [dialog, setDialog] = useState<"cancel" | "move" | "report" | null>(
    null
  )
  const canJoin =
    upcoming && new Date(b.scheduledAt).getTime() - now <= JOIN_OPENS_MS
  const label = b.isTrial
    ? "Trial class"
    : b.kind === "package"
      ? "Package class"
      : "1:1 class"

  return (
    <Item variant="outline" size="sm">
      <ItemContent>
        <ItemTitle>
          {istDate(b.scheduledAt)}
          <StatusBadge status={b.status} />
        </ItemTitle>
        <ItemDescription>
          {label}, {b.durationMinutes} min
          {b.status === "no_show" &&
            b.noShowParty === "learner" &&
            ", marked as missed"}
          {b.cancellationReason && ` - ${b.cancellationReason}`}
        </ItemDescription>
        {b.issue && (
          <Badge variant="secondary">
            Reported
            {b.issue.resolution ? `: ${b.issue.resolution}` : ", under review"}
          </Badge>
        )}
      </ItemContent>
      <ItemActions className="flex-wrap">
        {upcoming && (
          <>
            {canJoin ? (
              <Link
                href={`/learn/classroom/${b.id}`}
                className={buttonVariants({ size: "sm" })}
              >
                Join
              </Link>
            ) : (
              <LinkButton href={`/learn/classroom/${b.id}`}>Details</LinkButton>
            )}
            {b.freeChange && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setDialog("move")}
              >
                Move
              </Button>
            )}
            <Button
              size="sm"
              variant="outline"
              onClick={() => setDialog("cancel")}
            >
              Cancel
            </Button>
          </>
        )}
        {b.canReport && !b.issue && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => setDialog("report")}
          >
            Report a problem
          </Button>
        )}
      </ItemActions>

      <ReasonDialog
        open={dialog === "cancel"}
        onOpenChange={(o) => setDialog(o ? "cancel" : null)}
        title="Cancel this class?"
        description={
          b.freeChange
            ? b.kind === "package"
              ? "The class goes back to your package so you can pick another time."
              : "What you paid goes to your live class balance."
            : `It is less than ${FREE_CHANGE_HOURS} hours away, so the class is charged.`
        }
        confirmLabel="Cancel class"
        onConfirm={async (reason) => {
          await guard(() =>
            studentApi("mentorship/bookings/cancel", {
              bookingId: b.id,
              reason,
            })
          )
          toast.add({ title: "Class cancelled" })
          reload()
        }}
      />
      <ReasonDialog
        open={dialog === "report"}
        onOpenChange={(o) => setDialog(o ? "report" : null)}
        title="Report a problem"
        description="Tell us if the teacher did not take this class. Our team will look into it."
        label="What happened?"
        minLength={5}
        destructive={false}
        confirmLabel="Send report"
        onConfirm={async (note) => {
          await guard(() =>
            studentApi("mentorship/bookings/report", { bookingId: b.id, note })
          )
          toast.add({ title: "Report sent" })
          reload()
        }}
      />
      <PickTimeDialog
        open={dialog === "move"}
        onOpenChange={(o) => setDialog(o ? "move" : null)}
        minutes={b.durationMinutes}
        title="Move this class"
        description={`Now ${istDate(b.scheduledAt)}.`}
        confirmLabel="Move class"
        onConfirm={async (startTime) => {
          await guard(() =>
            studentApi("mentorship/bookings/reschedule", {
              bookingId: b.id,
              newStartTime: startTime,
            })
          )
          toast.add({ title: "Class moved" })
          reload()
        }}
      />
    </Item>
  )
}

function PackageCard({
  pkg: p,
  reload,
}: {
  pkg: PackageView
  reload: () => void
}) {
  const guard = useGuard()
  const action = useAction()
  const [picking, setPicking] = useState(false)
  const waiting = p.waitingCredits.length
  const update = (body: { autoRenew?: boolean; nextClassesPerWeek?: number }) =>
    action.run(async () => {
      await guard(() =>
        studentApi("mentorship/packages/update", { packageId: p.id, ...body })
      )
      reload()
    })

  const payNow = () =>
    action.run(async () => {
      const res = await guard(() =>
        studentApi<
          { kind: "checkout"; session: CheckoutSession } | { kind: "completed" }
        >("mentorship/packages/pay-now", { packageId: p.id })
      )
      if (res.kind === "checkout") {
        await payInPopup(res.session)
        await studentApi("payment/cashfree/verify", {
          orderId: res.session.orderId,
        })
      }
      toast.add({ title: "Payment received" })
      reload()
    })

  return (
    <Section title="Your package">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <StatusBadge status={p.status} />
        <span>
          {p.classesPerWeek} x {p.classMinutes} min a week,{" "}
          {money(p.pricePerClass)} a class
        </span>
      </div>
      {p.cycle && (
        <p className="text-sm text-muted-foreground">
          Cycle {p.cycle.number}: {istDate(p.cycle.startsAt)} to{" "}
          {istDate(p.cycle.endsAt)}
        </p>
      )}

      {p.renewal?.status === "failed" && (
        <Alert variant="destructive">
          <AlertDescription className="flex flex-col gap-2">
            <p>
              The autopay renewal of {money(p.renewal.amount)} did not go
              through
              {p.renewal.failureReason && ` (${p.renewal.failureReason})`}.
              {p.renewal.graceUntil &&
                ` Pay by ${istDate(p.renewal.graceUntil)} to keep your package.`}
            </p>
            <Button
              size="sm"
              className="self-start"
              disabled={action.busy}
              onClick={payNow}
            >
              Pay {money(p.renewal.amount)} now
            </Button>
          </AlertDescription>
        </Alert>
      )}
      {p.renewal?.status === "pending" && (
        <p className="text-sm text-muted-foreground">
          Renewal of {money(p.renewal.amount)} is being collected by autopay.
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <p className="me-auto text-sm">
          {waiting
            ? `${waiting} paid class${waiting > 1 ? "es" : ""} waiting for a time.`
            : "Every paid class has a time."}
        </p>
        {waiting > 0 && (
          <Button size="sm" onClick={() => setPicking(true)}>
            Pick a time
          </Button>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Classes a week from the next cycle">
          <Select
            value={String(p.nextClassesPerWeek ?? p.classesPerWeek)}
            disabled={action.busy}
            onChange={(e) =>
              update({ nextClassesPerWeek: Number(e.target.value) })
            }
            options={Array.from({ length: p.maxClassesPerWeek }, (_, i) => ({
              value: String(i + 1),
              label: `${i + 1} a week`,
            }))}
          />
        </Field>
        <div className="flex flex-col justify-end gap-1">
          <Checkbox
            label="Renew by autopay"
            checked={p.autoRenew}
            disabled={action.busy}
            onCheckedChange={(v) => update({ autoRenew: v })}
          />
          {!p.autopayActive && (
            <p className="text-xs text-muted-foreground">
              Autopay is not active.
            </p>
          )}
        </div>
      </div>

      <ErrorText>{action.error}</ErrorText>

      <div>
        <ConfirmButton
          disabled={action.busy}
          message="End this package now? Classes waiting for a time go to your live class balance."
          onConfirm={() =>
            action.run(async () => {
              const res = await guard(() =>
                studentApi<{ released: number }>("mentorship/packages/cancel", {
                  packageId: p.id,
                })
              )
              toast.add({
                title: "Package ended",
                description: res.released
                  ? `${money(res.released)} went to your live class balance.`
                  : undefined,
              })
              reload()
            })
          }
        >
          End package
        </ConfirmButton>
      </div>

      <PickTimeDialog
        open={picking}
        onOpenChange={setPicking}
        minutes={p.classMinutes}
        title="Pick a class time"
        description={`${waiting} class${waiting === 1 ? "" : "es"} waiting.`}
        confirmLabel="Book this time"
        onConfirm={async (startTime) => {
          await guard(() =>
            studentApi("mentorship/credits/schedule", {
              creditId: p.waitingCredits[0].id,
              startTime,
            })
          )
          toast.add({ title: "Class booked", description: istDate(startTime) })
          reload()
        }}
      />
    </Section>
  )
}

function PickTimeDialog({
  open,
  onOpenChange,
  minutes,
  title,
  description,
  confirmLabel,
  onConfirm,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  minutes: number
  title: string
  description?: string
  confirmLabel: string
  onConfirm: (startTime: string) => Promise<unknown>
}) {
  const action = useAction()
  const [slot, setSlot] = useState<string | null>(null)
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) {
          setSlot(null)
          action.setError(null)
        }
        onOpenChange(o)
      }}
    >
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        {open && (
          <SlotPicker minutes={minutes} value={slot} onChange={setSlot} />
        )}
        <ErrorText>{action.error}</ErrorText>
        <DialogFooter>
          <Button
            disabled={!slot || action.busy}
            onClick={async () => {
              const ok = await action.run(() => onConfirm(slot!))
              if (ok !== null) {
                setSlot(null)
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
