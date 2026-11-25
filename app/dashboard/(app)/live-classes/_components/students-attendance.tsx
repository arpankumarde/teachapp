"use client"

import { useState } from "react"
import { qs, teacherApi } from "@/lib/client"
import {
  Button,
  Checkbox,
  Empty,
  ErrorText,
  Loading,
  Section,
  Select,
  Table,
  date,
  money,
  useAction,
  useLoad,
} from "@/components/dash"
import { Badge } from "@/components/ui/badge"
import { toast } from "@/components/ui/toast"
import { StatusBadge, istDate } from "./shared"

type Roster = {
  students: {
    enrollmentId: string
    studentId: number
    name: string
    email: string | null
    status: "enrolled" | "refunded" | "removed"
    amountPaid: number
    enrolledAt: string
    refundedAt: string | null
    refundStatus: string | null
  }[]
  classes: { id: string; title: string; startTime: string; status: string }[]
  attendance: {
    classId: string
    studentId: number
    present: boolean
    source: "auto" | "teacher"
  }[]
}

export function StudentsAttendance({ courseId }: { courseId: string }) {
  const roster = useLoad(
    () =>
      teacherApi<Roster>(
        "teacher/live-courses/students" + qs({ liveCourseId: courseId })
      ),
    [courseId]
  )
  const data = roster.data

  return (
    <>
      <Section title="Students">
        {roster.loading && !data && <Loading />}
        <ErrorText>{roster.error}</ErrorText>
        {data && (
          <Table
            rows={data.students}
            rowKey={(s) => s.enrollmentId}
            empty="No students yet."
            columns={[
              { label: "Name", render: (s) => s.name },
              { label: "Email", render: (s) => s.email ?? "-" },
              { label: "Paid", render: (s) => money(s.amountPaid) },
              { label: "Joined", render: (s) => date(s.enrolledAt) },
              {
                label: "Status",
                render: (s) => (
                  <div className="flex flex-col gap-1">
                    <StatusBadge status={s.status} />
                    {s.refundStatus && (
                      <span className="text-xs">
                        Refund {s.refundStatus}
                        {s.refundedAt ? `, ${date(s.refundedAt)}` : ""}
                      </span>
                    )}
                  </div>
                ),
              },
            ]}
          />
        )}
      </Section>
      {data && <Attendance data={data} onSaved={roster.reload} />}
    </>
  )
}

function Attendance({ data, onSaved }: { data: Roster; onSaved: () => void }) {
  const enrolled = data.students.filter((s) => s.status === "enrolled")
  const [classId, setClassId] = useState(
    data.classes[data.classes.length - 1]?.id ?? ""
  )

  if (data.classes.length === 0) {
    return (
      <Section title="Attendance">
        <Empty>Attendance opens once the first class has started.</Empty>
      </Section>
    )
  }
  return (
    <Section title="Attendance">
      <p className="text-sm text-muted-foreground">
        Attendance is marked automatically from the classroom. Correct it here
        if needed.
      </p>
      <Select
        aria-label="Class"
        value={classId}
        onChange={(e) => setClassId(e.target.value)}
        options={data.classes.map((c) => ({
          value: c.id,
          label: `${c.title} - ${istDate(c.startTime)}${c.status === "cancelled" ? " (cancelled)" : ""}`,
        }))}
      />
      {enrolled.length === 0 ? (
        <Empty>No enrolled students.</Empty>
      ) : (
        <AttendanceForm
          key={classId + JSON.stringify(data.attendance)}
          classId={classId}
          students={enrolled}
          marks={data.attendance.filter((a) => a.classId === classId)}
          onSaved={onSaved}
        />
      )}
    </Section>
  )
}

function AttendanceForm({
  classId,
  students,
  marks,
  onSaved,
}: {
  classId: string
  students: Roster["students"]
  marks: Roster["attendance"]
  onSaved: () => void
}) {
  const action = useAction()
  const [present, setPresent] = useState<Record<number, boolean>>(() =>
    Object.fromEntries(
      students.map((s) => [
        s.studentId,
        marks.find((m) => m.studentId === s.studentId)?.present ?? false,
      ])
    )
  )

  return (
    <div className="flex flex-col gap-3">
      <Table
        rows={students}
        rowKey={(s) => s.studentId}
        columns={[
          { label: "Student", render: (s) => s.name },
          {
            label: "Present",
            render: (s) => (
              <Checkbox
                label={present[s.studentId] ? "Present" : "Absent"}
                checked={present[s.studentId]}
                onCheckedChange={(v) =>
                  setPresent((p) => ({ ...p, [s.studentId]: v }))
                }
              />
            ),
          },
          {
            label: "Source",
            render: (s) => {
              const m = marks.find((x) => x.studentId === s.studentId)
              return m ? (
                <Badge variant="outline">
                  {m.source === "auto" ? "Classroom" : "You"}
                </Badge>
              ) : (
                "-"
              )
            },
          },
        ]}
      />
      <ErrorText>{action.error}</ErrorText>
      <div>
        <Button
          disabled={action.busy}
          onClick={async () => {
            const ok = await action.run(() =>
              teacherApi("teacher/live-courses/attendance", {
                classId,
                marks: students.map((s) => ({
                  studentId: s.studentId,
                  present: !!present[s.studentId],
                })),
              })
            )
            if (ok) {
              toast.add({ title: "Attendance saved" })
              onSaved()
            }
          }}
        >
          {action.busy ? "Saving..." : "Save attendance"}
        </Button>
      </div>
    </div>
  )
}
