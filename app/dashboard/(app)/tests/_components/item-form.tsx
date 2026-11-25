"use client"

import { useState } from "react"
import {
  Button,
  ErrorText,
  Field,
  Input,
  Textarea,
  useAction,
} from "@/components/dash"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Switch } from "@/components/ui/switch"
import { postWithDates, type TestItem } from "../_lib/api"

type Timing = "overall" | "subject" | "question"

const TIMING: { value: Timing; label: string; hint: string }[] = [
  {
    value: "overall",
    label: "One timer for the whole test",
    hint: "Uses the duration below.",
  },
  {
    value: "subject",
    label: "Subject-wise timing",
    hint: "Each subject gets its own duration, set on the subject.",
  },
  {
    value: "question",
    label: "Question-wise timing",
    hint: "Each question gets its own time in seconds.",
  },
]

const toLocalInput = (iso: string | null) => {
  if (!iso) return ""
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

// Create (no `item`) or edit one test inside a series, including its timing mode.
export function ItemForm({
  packageId,
  item,
  onSaved,
}: {
  packageId: number
  item?: TestItem
  onSaved: () => void
}) {
  const [f, setF] = useState(() => ({
    title: item?.title ?? "",
    description: item?.description ?? "",
    durationMinutes: String(item?.durationMinutes ?? 60),
    isFree: !!item?.isFree,
    calculatorEnabled: !!item?.calculatorEnabled,
    timing: (item?.subjectWiseTiming
      ? "subject"
      : item?.questionWiseTiming
        ? "question"
        : "overall") as Timing,
    subject: item?.subject ?? "",
    scheduledDate: toLocalInput(item?.scheduledDate ?? null),
  }))
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) =>
    setF((p) => ({ ...p, [k]: v }))
  const { busy, error, run } = useAction()

  const submit = async () => {
    const body = {
      title: f.title.trim(),
      description: f.description.trim() || null,
      durationMinutes: Number(f.durationMinutes || 0),
      isFree: f.isFree,
      calculatorEnabled: f.calculatorEnabled,
      subjectWiseTiming: f.timing === "subject",
      questionWiseTiming: f.timing === "question",
      subject: f.subject.trim(),
      scheduledDate: f.scheduledDate ? new Date(f.scheduledDate) : null,
    }
    if (item) {
      await postWithDates(
        "teacher/test-items/update",
        { itemId: item.id, ...body },
        ["scheduledDate"]
      )
    } else {
      await postWithDates("teacher/test-items/create", { packageId, ...body }, [
        "scheduledDate",
      ])
    }
    onSaved()
  }

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        run(submit)
      }}
    >
      <Field label="Test title">
        <Input
          value={f.title}
          onChange={(e) => set("title", e.target.value)}
          required
          minLength={3}
        />
      </Field>
      <Field label="Description" hint="Optional">
        <Textarea
          rows={2}
          value={f.description}
          onChange={(e) => set("description", e.target.value)}
        />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Duration (minutes)">
          <Input
            type="number"
            min={0}
            value={f.durationMinutes}
            onChange={(e) => set("durationMinutes", e.target.value)}
          />
        </Field>
        <Field label="Subject label" hint="Optional, shown on the test card">
          <Input
            value={f.subject}
            onChange={(e) => set("subject", e.target.value)}
          />
        </Field>
        <Field label="Scheduled for" hint="Optional">
          <Input
            type="datetime-local"
            value={f.scheduledDate}
            onChange={(e) => set("scheduledDate", e.target.value)}
          />
        </Field>
      </div>
      <div className="flex flex-col gap-2">
        <Label>Timing mode</Label>
        <RadioGroup
          value={f.timing}
          onValueChange={(v) => set("timing", v as Timing)}
        >
          {TIMING.map((t) => (
            <div key={t.value} className="flex items-start gap-2">
              <RadioGroupItem
                id={`timing-${t.value}`}
                value={t.value}
                className="mt-0.5"
              />
              <Label
                htmlFor={`timing-${t.value}`}
                className="flex flex-col items-start gap-0.5"
              >
                <span>{t.label}</span>
                <span className="text-xs font-normal text-muted-foreground">
                  {t.hint}
                </span>
              </Label>
            </div>
          ))}
        </RadioGroup>
      </div>
      <div className="flex flex-wrap gap-6">
        <div className="flex items-center gap-2">
          <Switch
            id="item-free"
            checked={f.isFree}
            onCheckedChange={(v) => set("isFree", v)}
          />
          <Label htmlFor="item-free">Free preview test</Label>
        </div>
        <div className="flex items-center gap-2">
          <Switch
            id="item-calc"
            checked={f.calculatorEnabled}
            onCheckedChange={(v) => set("calculatorEnabled", v)}
          />
          <Label htmlFor="item-calc">On-screen calculator</Label>
        </div>
      </div>
      <ErrorText>{error}</ErrorText>
      <div>
        <Button type="submit" disabled={busy}>
          {busy ? "Saving..." : item ? "Save test" : "Add test"}
        </Button>
      </div>
    </form>
  )
}
