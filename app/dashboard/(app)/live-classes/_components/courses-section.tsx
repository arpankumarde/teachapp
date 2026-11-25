"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { qs, teacherApi } from "@/lib/client"
import {
  Button,
  ErrorText,
  LinkButton,
  Loading,
  Section,
  Table,
  money,
  useLoad,
} from "@/components/dash"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { toast } from "@/components/ui/toast"
import { CourseForm } from "./course-form"
import { StatusBadge, istDate } from "./shared"

type CourseRow = {
  id: string
  slug: string
  title: string
  status: string
  price: number
  seatLimit: number
  enrolledCount: number
  classCount: number
  startsOn: string | null
  nextClassAt: string | null
}

export function CoursesSection() {
  const router = useRouter()
  const list = useLoad(() =>
    teacherApi<{ courses: CourseRow[]; canCreate: boolean }>(
      "teacher/live-courses/list"
    )
  )
  const [open, setOpen] = useState(false)

  return (
    <Section title="Live courses">
      <p className="text-sm text-muted-foreground">
        Multi-week live batches with a timetable of classes. Students buy a seat
        and join each class in the classroom.
      </p>
      {list.loading && <Loading />}
      <ErrorText>{list.error}</ErrorText>
      {list.data && (
        <>
          <div>
            <Button
              disabled={!list.data.canCreate}
              onClick={() => setOpen(true)}
            >
              New live course
            </Button>
            {!list.data.canCreate && (
              <p className="mt-2 text-xs text-muted-foreground">
                You can create live courses once your live teaching application
                is approved.
              </p>
            )}
          </div>
          <Table
            rows={list.data.courses}
            rowKey={(c) => c.id}
            empty="No live courses yet."
            columns={[
              { label: "Title", render: (c) => c.title },
              {
                label: "Status",
                render: (c) => <StatusBadge status={c.status} />,
              },
              { label: "Price", render: (c) => money(c.price) },
              {
                label: "Seats",
                render: (c) => `${c.enrolledCount} / ${c.seatLimit}`,
              },
              { label: "Classes", render: (c) => c.classCount },
              { label: "Next class", render: (c) => istDate(c.nextClassAt) },
              {
                label: "Actions",
                render: (c) => (
                  <LinkButton href={`/dashboard/live-classes/courses/${c.id}`}>
                    Manage
                  </LinkButton>
                ),
              },
            ]}
          />
        </>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>New live course</DialogTitle>
            <DialogDescription>
              It starts as a draft. Add the syllabus and classes, then publish.
            </DialogDescription>
          </DialogHeader>
          <CourseForm
            submitLabel="Create course"
            onSaved={(res) => {
              toast.add({ title: "Live course created" })
              setOpen(false)
              router.push(`/dashboard/live-classes/courses/${res.id}`)
            }}
          />
        </DialogContent>
      </Dialog>
    </Section>
  )
}

type GroupLesson = {
  id: string
  title: string
  startTime: string
  durationMinutes: number
  pricePerLearner: number
  maxCapacity: number
  enrolledCount: number
  status: string
  cancellationReason: string | null
}

type RosterRow = {
  enrollmentId: string
  studentName: string
  studentEmail: string | null
  status: string
  amountPaid: number
  enrolledAt: string
}

// Standalone group lessons were retired on 18-11-2026 in favour of live
// courses; older ones are listed read-only.
export function GroupLessonsSection() {
  const list = useLoad(() =>
    teacherApi<{ groupLessons: GroupLesson[] }>("teacher/group-lessons/list")
  )
  const [rosterOf, setRosterOf] = useState<GroupLesson | null>(null)

  if (list.data && list.data.groupLessons.length === 0) return null
  return (
    <Section title="Past group lessons">
      <p className="text-sm text-muted-foreground">
        Group lessons were replaced by live courses. Older ones are shown here
        for reference.
      </p>
      {list.loading && <Loading />}
      <ErrorText>{list.error}</ErrorText>
      {list.data && (
        <Table
          rows={list.data.groupLessons}
          rowKey={(g) => g.id}
          columns={[
            { label: "Title", render: (g) => g.title },
            { label: "When", render: (g) => istDate(g.startTime) },
            {
              label: "Learners",
              render: (g) => `${g.enrolledCount} / ${g.maxCapacity}`,
            },
            { label: "Price", render: (g) => money(g.pricePerLearner) },
            {
              label: "Status",
              render: (g) => <StatusBadge status={g.status} />,
            },
            {
              label: "Actions",
              render: (g) => (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setRosterOf(g)}
                >
                  Learners
                </Button>
              ),
            },
          ]}
        />
      )}
      <Dialog open={!!rosterOf} onOpenChange={(o) => !o && setRosterOf(null)}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{rosterOf?.title}</DialogTitle>
          </DialogHeader>
          {rosterOf && <Roster id={rosterOf.id} />}
        </DialogContent>
      </Dialog>
    </Section>
  )
}

function Roster({ id }: { id: string }) {
  const roster = useLoad(
    () =>
      teacherApi<{ roster: RosterRow[] }>(
        "teacher/group-lessons/roster" + qs({ groupLessonId: id })
      ),
    [id]
  )
  if (roster.loading) return <Loading />
  if (!roster.data) return <ErrorText>{roster.error}</ErrorText>
  return (
    <Table
      rows={roster.data.roster}
      rowKey={(r) => r.enrollmentId}
      empty="No learners."
      columns={[
        { label: "Name", render: (r) => r.studentName },
        { label: "Email", render: (r) => r.studentEmail ?? "-" },
        { label: "Paid", render: (r) => money(r.amountPaid) },
        { label: "Status", render: (r) => <StatusBadge status={r.status} /> },
      ]}
    />
  )
}
