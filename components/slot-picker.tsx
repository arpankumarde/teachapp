"use client"

import { useMemo, useState } from "react"
import { Button, Empty, ErrorText, Loading, useLoad } from "@/components/dash"

type Slot = { startTime: string; endTime: string }

const IST = "Asia/Kolkata"

const dayKey = (iso: string) =>
  new Date(iso).toLocaleDateString("en-CA", { timeZone: IST })

const dayLabel = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", {
    timeZone: IST,
    weekday: "short",
    day: "numeric",
    month: "short",
  })

const timeLabel = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-IN", {
    timeZone: IST,
    hour: "numeric",
    minute: "2-digit",
  })

async function loadSlots(minutes: number): Promise<Slot[]> {
  const res = await fetch(`/api/slots?durationMinutes=${minutes}`)
  const data = (await res.json().catch(() => null)) as {
    slots?: Slot[]
    error?: string
  } | null
  if (!res.ok || !data?.slots) {
    throw new Error(data?.error || `Could not load times (${res.status})`)
  }
  return data.slots
}

// The teacher's open times for one class length, by day, shown in IST.
export function SlotPicker({
  minutes,
  value,
  onChange,
}: {
  minutes: number
  value: string | null
  onChange: (startTime: string | null) => void
}) {
  const slots = useLoad(() => loadSlots(minutes), [minutes])
  const days = useMemo(() => {
    const map = new Map<string, Slot[]>()
    for (const s of slots.data ?? []) {
      const k = dayKey(s.startTime)
      map.set(k, [...(map.get(k) ?? []), s])
    }
    return [...map.entries()]
  }, [slots.data])
  const [picked, setPicked] = useState<string | null>(null)
  const day = days.find(([k]) => k === picked) ?? days[0]

  if (slots.loading && !slots.data) return <Loading />
  if (slots.error) return <ErrorText>{slots.error}</ErrorText>
  if (!days.length) {
    return <Empty>No open times in the next few weeks. Check back soon.</Empty>
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-2 overflow-x-auto pb-1">
        {days.map(([k, list]) => (
          <Button
            key={k}
            size="sm"
            variant={day?.[0] === k ? "default" : "outline"}
            className="shrink-0"
            onClick={() => {
              setPicked(k)
              onChange(null)
            }}
          >
            {dayLabel(list[0].startTime)}
          </Button>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
        {day?.[1].map((s) => (
          <Button
            key={s.startTime}
            size="sm"
            variant={value === s.startTime ? "default" : "outline"}
            onClick={() => onChange(s.startTime)}
          >
            {timeLabel(s.startTime)}
          </Button>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">Times are in IST.</p>
    </div>
  )
}
