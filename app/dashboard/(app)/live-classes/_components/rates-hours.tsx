"use client"

import { useState } from "react"
import { teacherApi } from "@/lib/client"
import {
  Button,
  Checkbox,
  ConfirmButton,
  ErrorText,
  Field,
  Input,
  Loading,
  Section,
  Select,
  Table,
  money,
  useAction,
  useLoad,
} from "@/components/dash"
import { Calendar } from "@/components/ui/calendar"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { toast } from "@/components/ui/toast"
import { DAY_NAMES } from "./shared"

type Rate = {
  enabled: boolean
  durations: number[]
  prices: {
    classShort: number
    classFull: number
    trialShort: number
    trialFull: number
    trialDiscount: boolean
  } | null
  trialDiscount: boolean
  minClassPriceShort: number
  minClassPriceFull: number
  trialDiscountPercentShort: number
  trialDiscountPercentFull: number
}

export function RatesSection({ onSaved }: { onSaved: () => void }) {
  const rate = useLoad(() => teacherApi<Rate>("teacher/mentorship/rate"))
  if (!rate.data) {
    return rate.loading ? <Loading /> : <ErrorText>{rate.error}</ErrorText>
  }
  return (
    <RatesForm
      key={JSON.stringify(rate.data)}
      rate={rate.data}
      onSaved={() => {
        rate.reload()
        onSaved()
      }}
    />
  )
}

function RatesForm({ rate, onSaved }: { rate: Rate; onSaved: () => void }) {
  const action = useAction()
  const [short, setShort] = useState(String(rate.prices?.classShort ?? ""))
  const [full, setFull] = useState(String(rate.prices?.classFull ?? ""))
  const [discount, setDiscount] = useState(rate.trialDiscount)

  const save = async (
    body: Record<string, unknown>,
    done: string
  ): Promise<void> => {
    const ok = await action.run(() =>
      teacherApi("teacher/mentorship/rate", body)
    )
    if (ok) {
      toast.add({ title: done })
      onSaved()
    }
  }

  return (
    <Section title="1:1 prices">
      <div className="flex items-center gap-3">
        <Switch
          id="bookings-on"
          checked={rate.enabled}
          disabled={action.busy}
          onCheckedChange={(v) =>
            save(
              { enabled: v },
              v ? "1:1 bookings turned on" : "1:1 bookings turned off"
            )
          }
        />
        <Label htmlFor="bookings-on">Accept 1:1 bookings</Label>
      </div>
      <p className="text-sm text-muted-foreground">
        Short session is 25 min (at least {money(rate.minClassPriceShort)}),
        full session is 50 min (at least {money(rate.minClassPriceFull)}).
        {rate.prices &&
          ` Trial prices now: short ${money(rate.prices.trialShort)}, full ${money(rate.prices.trialFull)}.`}
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Short session price (whole rupees)">
          <Input
            type="number"
            min={rate.minClassPriceShort}
            value={short}
            onChange={(e) => setShort(e.target.value)}
          />
        </Field>
        <Field label="Full session price (whole rupees)">
          <Input
            type="number"
            min={rate.minClassPriceFull}
            value={full}
            onChange={(e) => setFull(e.target.value)}
          />
        </Field>
      </div>
      <Checkbox
        label={`Discount the trial class (${rate.trialDiscountPercentShort}% off short, ${rate.trialDiscountPercentFull}% off full)`}
        checked={discount}
        onCheckedChange={setDiscount}
      />
      <div>
        <Button
          disabled={action.busy || !short || !full}
          onClick={() =>
            save(
              {
                enabled: rate.enabled,
                prices: {
                  classShort: Number(short),
                  classFull: Number(full),
                  trialDiscount: discount,
                },
              },
              "Prices saved"
            )
          }
        >
          Save prices
        </Button>
      </div>
      <ErrorText>{action.error}</ErrorText>
    </Section>
  )
}

type Window = {
  dayOfWeek: number
  startTime: string
  endTime: string
  isActive: boolean
}

type Availability = {
  timezone: string
  windows: Window[]
  blockedDates: { id: string; blockedDate: string; reason: string | null }[]
}

export function HoursSection({ onSaved }: { onSaved: () => void }) {
  const avail = useLoad(() =>
    teacherApi<Availability>("teacher/mentorship/availability/get")
  )
  if (!avail.data) {
    return avail.loading ? <Loading /> : <ErrorText>{avail.error}</ErrorText>
  }
  return (
    <>
      <HoursForm
        key={JSON.stringify(avail.data.windows) + avail.data.timezone}
        initial={avail.data}
        onSaved={() => {
          avail.reload()
          onSaved()
        }}
      />
      <DaysOff data={avail.data} reload={avail.reload} />
    </>
  )
}

function HoursForm({
  initial,
  onSaved,
}: {
  initial: Availability
  onSaved: () => void
}) {
  const action = useAction()
  const [timezone, setTimezone] = useState(initial.timezone || "Asia/Kolkata")
  const [windows, setWindows] = useState<Window[]>(
    initial.windows.map((w) => ({
      dayOfWeek: w.dayOfWeek,
      startTime: w.startTime.slice(0, 5),
      endTime: w.endTime.slice(0, 5),
      isActive: w.isActive,
    }))
  )

  const update = (i: number, patch: Partial<Window>) =>
    setWindows((ws) => ws.map((w, j) => (j === i ? { ...w, ...patch } : w)))

  const save = async () => {
    const ok = await action.run(() =>
      teacherApi("teacher/mentorship/availability/set", {
        timezone: timezone.trim(),
        windows,
      })
    )
    if (ok) {
      toast.add({ title: "Weekly hours saved" })
      onSaved()
    }
  }

  return (
    <Section title="Weekly hours">
      <Field
        label="Timezone"
        hint="Students see your slots in their own timezone. For example Asia/Kolkata."
      >
        <Input value={timezone} onChange={(e) => setTimezone(e.target.value)} />
      </Field>
      {windows.length === 0 && (
        <p className="text-sm text-muted-foreground">
          No hours yet. Add a window below.
        </p>
      )}
      {windows.map((w, i) => (
        <div
          key={i}
          className="grid items-end gap-3 sm:grid-cols-[1fr_1fr_1fr_auto_auto]"
        >
          <Field label="Day">
            <Select
              value={w.dayOfWeek}
              onChange={(e) => update(i, { dayOfWeek: Number(e.target.value) })}
              options={DAY_NAMES.map((d, v) => ({ value: v, label: d }))}
            />
          </Field>
          <Field label="From">
            <Input
              type="time"
              value={w.startTime}
              onChange={(e) => update(i, { startTime: e.target.value })}
            />
          </Field>
          <Field label="To">
            <Input
              type="time"
              value={w.endTime}
              onChange={(e) => update(i, { endTime: e.target.value })}
            />
          </Field>
          <Checkbox
            label="Active"
            checked={w.isActive}
            onCheckedChange={(v) => update(i, { isActive: v })}
          />
          <Button
            size="sm"
            variant="outline"
            onClick={() => setWindows((ws) => ws.filter((_, j) => j !== i))}
          >
            Remove
          </Button>
        </div>
      ))}
      <div className="flex gap-2">
        <Button
          variant="outline"
          onClick={() =>
            setWindows((ws) => [
              ...ws,
              {
                dayOfWeek: 1,
                startTime: "09:00",
                endTime: "12:00",
                isActive: true,
              },
            ])
          }
        >
          Add window
        </Button>
        <Button disabled={action.busy} onClick={save}>
          Save hours
        </Button>
      </div>
      <ErrorText>{action.error}</ErrorText>
    </Section>
  )
}

const ymd = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`

function DaysOff({ data, reload }: { data: Availability; reload: () => void }) {
  const action = useAction()
  const [day, setDay] = useState<Date | undefined>()
  const [reason, setReason] = useState("")
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const blocked = data.blockedDates.map((b) => {
    const [y, m, d] = b.blockedDate.slice(0, 10).split("-").map(Number)
    return new Date(y, m - 1, d)
  })

  const add = async () => {
    if (!day) return
    const ok = await action.run(() =>
      teacherApi("teacher/mentorship/blocked-dates/add", {
        blockedDate: ymd(day),
        ...(reason.trim() ? { reason: reason.trim() } : {}),
      })
    )
    if (ok) {
      toast.add({ title: "Day off added" })
      setDay(undefined)
      setReason("")
      reload()
    }
  }

  return (
    <Section title="Days off">
      <div className="grid gap-4 md:grid-cols-[auto_1fr]">
        <div className="flex flex-col gap-3">
          <Calendar
            mode="single"
            selected={day}
            onSelect={setDay}
            disabled={[{ before: today }, ...blocked]}
            modifiers={{ blocked }}
            modifiersClassNames={{ blocked: "line-through" }}
            className="rounded-xl border"
          />
          <Field label="Reason (optional)">
            <Input value={reason} onChange={(e) => setReason(e.target.value)} />
          </Field>
          <Button disabled={action.busy || !day} onClick={add}>
            {day ? `Block ${ymd(day)}` : "Pick a date"}
          </Button>
        </div>
        <Table
          rows={data.blockedDates}
          rowKey={(r) => r.id}
          empty="No days off."
          columns={[
            { label: "Date", render: (r) => r.blockedDate.slice(0, 10) },
            { label: "Reason", render: (r) => r.reason ?? "-" },
            {
              label: "Actions",
              render: (r) => (
                <ConfirmButton
                  disabled={action.busy}
                  message="Remove this day off?"
                  onConfirm={async () => {
                    const ok = await action.run(() =>
                      teacherApi("teacher/mentorship/blocked-dates/delete", {
                        id: r.id,
                      })
                    )
                    if (ok) reload()
                  }}
                >
                  Remove
                </ConfirmButton>
              ),
            },
          ]}
        />
      </div>
      <ErrorText>{action.error}</ErrorText>
    </Section>
  )
}
