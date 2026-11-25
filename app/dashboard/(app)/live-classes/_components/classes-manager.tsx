"use client"

import { useState } from "react"
import { teacherApi } from "@/lib/client"
import {
  Button,
  Checkbox,
  ErrorText,
  Field,
  Input,
  Section,
  Select,
  Table,
  useAction,
} from "@/components/dash"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { toast } from "@/components/ui/toast"
import type { CourseClass, CourseDetail } from "./course-types"
import {
  ClassroomLink,
  NotesButton,
  ReasonDialog,
  StatusBadge,
  WEEKDAYS_ISO,
  istDate,
  useNow,
  istLocalToIso,
  isoToIstLocal,
} from "./shared"

function topicOptions(course: CourseDetail) {
  return [
    { value: "", label: "No topic" },
    ...course.modules.flatMap((m) =>
      m.topics.map((t) => ({ value: t.id, label: `${m.title} - ${t.title}` }))
    ),
  ]
}

export function ClassesManager({
  course,
  cancelRefundPerStudent,
  onChanged,
}: {
  course: CourseDetail
  cancelRefundPerStudent: number
  onChanged: () => void
}) {
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<CourseClass | null>(null)
  const [cancelling, setCancelling] = useState<CourseClass | null>(null)
  const topicName = (id: string | null) =>
    topicOptions(course).find((t) => t.value === (id ?? ""))?.label ?? "-"
  const now = useNow()
  const draft = course.status === "draft"
  const closed = course.status === "cancelled" || course.status === "completed"

  return (
    <Section title="Classes">
      <p className="text-sm text-muted-foreground">
        Times are in IST. Join opens the testkart.in classroom in a new tab.
      </p>
      {!closed && (
        <div>
          <Button onClick={() => setAdding(true)}>Add classes</Button>
        </div>
      )}
      <Table
        rows={course.classes}
        rowKey={(c) => c.id}
        empty="No classes yet."
        columns={[
          { label: "When", render: (c) => istDate(c.startTime) },
          { label: "Title", render: (c) => c.title },
          { label: "Length", render: (c) => `${c.durationMinutes} min` },
          { label: "Topic", render: (c) => topicName(c.topicId) },
          {
            label: "Status",
            render: (c) => (
              <div className="flex flex-col gap-1">
                <StatusBadge status={c.missed ? "missed" : c.status} />
                {c.cancellationReason && (
                  <span className="text-xs">{c.cancellationReason}</span>
                )}
              </div>
            ),
          },
          {
            label: "Actions",
            render: (c) => {
              const end =
                new Date(c.startTime).getTime() + c.durationMinutes * 60000
              const scheduled = c.status === "scheduled"
              return (
                <div className="flex flex-wrap gap-2">
                  {scheduled && end > now && !draft && (
                    <ClassroomLink kind="group" id={c.id} label="Join" />
                  )}
                  {scheduled && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setEditing(c)}
                    >
                      Edit
                    </Button>
                  )}
                  {scheduled && (
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => setCancelling(c)}
                    >
                      {draft ? "Delete" : "Cancel"}
                    </Button>
                  )}
                  <NotesButton
                    kind="group"
                    lessonId={c.id}
                    title={`${c.title}, ${istDate(c.startTime)}`}
                  />
                </div>
              )
            },
          },
        ]}
      />

      <AddClassesDialog
        open={adding}
        onOpenChange={setAdding}
        course={course}
        onDone={onChanged}
      />
      <EditClassDialog
        cls={editing}
        course={course}
        onClose={() => setEditing(null)}
        onDone={onChanged}
      />
      <ReasonDialog
        open={!!cancelling}
        onOpenChange={(o) => !o && setCancelling(null)}
        title={draft ? "Delete this class?" : "Cancel this class?"}
        description={
          draft
            ? "The course is a draft, so the class is removed."
            : `Enrolled students are told.${cancelRefundPerStudent > 0 ? ` Each student gets about Rs ${cancelRefundPerStudent} back.` : ""}`
        }
        confirmLabel={draft ? "Delete class" : "Cancel class"}
        optional
        onConfirm={async (reason) => {
          if (!cancelling) return null
          const res = await teacherApi<{ result: string }>(
            "teacher/live-courses/classes/cancel",
            { classId: cancelling.id, ...(reason ? { reason } : {}) }
          )
          toast.add({
            title:
              res.result === "deleted" ? "Class deleted" : "Class cancelled",
          })
          onChanged()
          return res
        }}
      />
    </Section>
  )
}

function AddClassesDialog({
  open,
  onOpenChange,
  course,
  onDone,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  course: CourseDetail
  onDone: () => void
}) {
  const action = useAction()
  const [mode, setMode] = useState<"single" | "pattern">("single")
  const [title, setTitle] = useState("")
  const [start, setStart] = useState("")
  const [topicId, setTopicId] = useState("")
  const [minutes, setMinutes] = useState(String(course.defaultClassMinutes))
  const [prefix, setPrefix] = useState("Class")
  const [fromDate, setFromDate] = useState("")
  const [toDate, setToDate] = useState("")
  const [time, setTime] = useState("19:00")
  const [weekdays, setWeekdays] = useState<number[]>([])

  const submit = async () => {
    const body =
      mode === "single"
        ? {
            mode,
            liveCourseId: course.id,
            title: title.trim(),
            startTime: istLocalToIso(start),
            durationMinutes: Number(minutes),
            topicId: topicId || null,
          }
        : {
            mode,
            liveCourseId: course.id,
            titlePrefix: prefix.trim() || "Class",
            fromDate,
            toDate,
            weekdays,
            time,
            durationMinutes: Number(minutes),
          }
    const res = await action.run(() =>
      teacherApi<{ added: number }>("teacher/live-courses/classes/add", body)
    )
    if (res) {
      toast.add({ title: `Added ${res.added} class(es)` })
      setTitle("")
      setStart("")
      onOpenChange(false)
      onDone()
    }
  }

  const ready =
    mode === "single"
      ? !!title.trim() && !!start
      : !!fromDate && !!toDate && weekdays.length > 0 && !!time

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add classes</DialogTitle>
          <DialogDescription>
            One class, or a weekly pattern between two dates. Times are in IST.
          </DialogDescription>
        </DialogHeader>
        <Tabs
          value={mode}
          onValueChange={(v) => setMode(v as "single" | "pattern")}
        >
          <TabsList>
            <TabsTrigger value="single">One class</TabsTrigger>
            <TabsTrigger value="pattern">Weekly pattern</TabsTrigger>
          </TabsList>
          <TabsContent value="single" className="flex flex-col gap-3 pt-2">
            <Field label="Title">
              <Input value={title} onChange={(e) => setTitle(e.target.value)} />
            </Field>
            <Field label="Start (IST)">
              <Input
                type="datetime-local"
                value={start}
                onChange={(e) => setStart(e.target.value)}
              />
            </Field>
            <Field label="Topic">
              <Select
                value={topicId}
                onChange={(e) => setTopicId(e.target.value)}
                options={topicOptions(course)}
              />
            </Field>
          </TabsContent>
          <TabsContent value="pattern" className="flex flex-col gap-3 pt-2">
            <Field
              label="Title prefix"
              hint="Classes are named Prefix 1, Prefix 2 and so on."
            >
              <Input
                value={prefix}
                onChange={(e) => setPrefix(e.target.value)}
              />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="From date">
                <Input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                />
              </Field>
              <Field label="To date">
                <Input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                />
              </Field>
            </div>
            <div className="flex flex-wrap gap-3">
              {WEEKDAYS_ISO.map((d) => (
                <Checkbox
                  key={d.value}
                  label={d.label}
                  checked={weekdays.includes(d.value)}
                  onCheckedChange={(v) =>
                    setWeekdays((w) =>
                      v ? [...w, d.value] : w.filter((x) => x !== d.value)
                    )
                  }
                />
              ))}
            </div>
            <Field label="Time (IST)">
              <Input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
            </Field>
          </TabsContent>
        </Tabs>
        <Field label="Length (minutes)">
          <Input
            type="number"
            min={15}
            max={300}
            value={minutes}
            onChange={(e) => setMinutes(e.target.value)}
          />
        </Field>
        <ErrorText>{action.error}</ErrorText>
        <DialogFooter>
          <Button disabled={action.busy || !ready} onClick={submit}>
            {action.busy ? "Adding..." : "Add"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function EditClassDialog({
  cls,
  course,
  onClose,
  onDone,
}: {
  cls: CourseClass | null
  course: CourseDetail
  onClose: () => void
  onDone: () => void
}) {
  return (
    <Dialog open={!!cls} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit class</DialogTitle>
          <DialogDescription>
            Moving a class of a published course tells the enrolled students.
          </DialogDescription>
        </DialogHeader>
        {cls && (
          <EditClassForm
            key={cls.id}
            cls={cls}
            course={course}
            onDone={() => {
              onClose()
              onDone()
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function EditClassForm({
  cls,
  course,
  onDone,
}: {
  cls: CourseClass
  course: CourseDetail
  onDone: () => void
}) {
  const action = useAction()
  const [title, setTitle] = useState(cls.title)
  const [start, setStart] = useState(isoToIstLocal(cls.startTime))
  const [minutes, setMinutes] = useState(String(cls.durationMinutes))
  const [topicId, setTopicId] = useState(cls.topicId ?? "")

  return (
    <div className="flex flex-col gap-3">
      <Field label="Title">
        <Input value={title} onChange={(e) => setTitle(e.target.value)} />
      </Field>
      <Field label="Start (IST)">
        <Input
          type="datetime-local"
          value={start}
          onChange={(e) => setStart(e.target.value)}
        />
      </Field>
      <Field label="Length (minutes)">
        <Input
          type="number"
          min={15}
          max={300}
          value={minutes}
          onChange={(e) => setMinutes(e.target.value)}
        />
      </Field>
      <Field label="Topic">
        <Select
          value={topicId}
          onChange={(e) => setTopicId(e.target.value)}
          options={topicOptions(course)}
        />
      </Field>
      <ErrorText>{action.error}</ErrorText>
      <DialogFooter>
        <Button
          disabled={action.busy || !title.trim() || !start}
          onClick={async () => {
            const res = await action.run(() =>
              teacherApi<{ rescheduled: boolean }>(
                "teacher/live-courses/classes/update",
                {
                  classId: cls.id,
                  title: title.trim(),
                  startTime: istLocalToIso(start),
                  durationMinutes: Number(minutes),
                  topicId: topicId || null,
                }
              )
            )
            if (res) {
              toast.add({
                title: res.rescheduled
                  ? "Class moved, students told"
                  : "Class saved",
              })
              onDone()
            }
          }}
        >
          {action.busy ? "Saving..." : "Save class"}
        </Button>
      </DialogFooter>
    </div>
  )
}
