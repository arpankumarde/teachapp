"use client"

import { useParams } from "next/navigation"
import { TESTKART_WEB_URL } from "@/lib/hosts"
import { qs, teacherApi } from "@/lib/client"
import {
  Button,
  ConfirmButton,
  ErrorText,
  LinkButton,
  Loading,
  PageTitle,
  Section,
  money,
  useAction,
  useLoad,
} from "@/components/dash"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { buttonVariants } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { toast } from "@/components/ui/toast"
import { ClassesManager } from "../../_components/classes-manager"
import { CourseForm } from "../../_components/course-form"
import type { CourseResponse } from "../../_components/course-types"
import { StatusBadge, istDate } from "../../_components/shared"
import { StudentsAttendance } from "../../_components/students-attendance"
import { SyllabusEditor } from "../../_components/syllabus-editor"

export default function LiveCoursePage() {
  const { id } = useParams<{ id: string }>()
  const res = useLoad(
    () => teacherApi<CourseResponse>("teacher/live-courses/get" + qs({ id })),
    [id]
  )
  const action = useAction()
  const data = res.data
  const course = data?.course

  const publish = async (what: "publish" | "unpublish") => {
    const ok = await action.run(() =>
      teacherApi("teacher/live-courses/publish", {
        liveCourseId: id,
        action: what,
      })
    )
    if (ok) {
      toast.add({
        title: what === "publish" ? "Course published" : "Course unpublished",
      })
      res.reload()
    }
  }

  return (
    <div>
      <PageTitle
        actions={<LinkButton href="/dashboard/live-classes">Back</LinkButton>}
      >
        {course?.title ?? "Live course"}
      </PageTitle>
      {res.loading && !data && <Loading />}
      <ErrorText>{res.error}</ErrorText>
      {data && course && (
        <>
          <Section title="Overview">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={course.status} />
              <span className="text-sm">
                {course.enrolledCount} / {course.seatLimit} seats,{" "}
                {course.classCount} classes, {money(course.price)}
              </span>
            </div>
            <p className="text-sm text-muted-foreground">
              Runs {istDate(course.startsOn)} to {istDate(course.endsOn)}.
              {data.refundClosesAt &&
                ` Refund window closes ${istDate(data.refundClosesAt)}.`}
            </p>
            <p className="text-sm">
              You earn about {money(data.earnings.perClassPerStudent)} per
              student for each class held, {money(data.earnings.perStudent)} per
              student over the course (after the{" "}
              {data.earnings.platformFeePercentage}% fee).
              {data.earnings.fixed
                ? ""
                : " This follows the timetable until you publish."}
            </p>
            {course.cancellationReason && (
              <Alert variant="destructive">
                <AlertDescription>
                  Cancelled: {course.cancellationReason}
                </AlertDescription>
              </Alert>
            )}
            <div className="flex flex-wrap gap-2">
              {course.status === "draft" && (
                <Button
                  disabled={action.busy}
                  onClick={() => publish("publish")}
                >
                  Publish
                </Button>
              )}
              {course.status === "published" && (
                <ConfirmButton
                  disabled={action.busy}
                  message="Unpublish this course? It stops selling."
                  onConfirm={() => publish("unpublish")}
                >
                  Unpublish
                </ConfirmButton>
              )}
              {course.status === "published" && (
                <a
                  href={`${TESTKART_WEB_URL}/live-courses/${course.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                >
                  View on testkart.in
                </a>
              )}
            </div>
            <ErrorText>{action.error}</ErrorText>
          </Section>

          <Tabs defaultValue="classes">
            <TabsList className="flex-wrap">
              <TabsTrigger value="classes">Classes</TabsTrigger>
              <TabsTrigger value="syllabus">Syllabus</TabsTrigger>
              <TabsTrigger value="students">
                Students and attendance
              </TabsTrigger>
              <TabsTrigger value="details">Details</TabsTrigger>
            </TabsList>
            <TabsContent value="classes" className="pt-4">
              <ClassesManager
                course={course}
                cancelRefundPerStudent={data.earnings.cancelRefundPerStudent}
                onChanged={res.reload}
              />
            </TabsContent>
            <TabsContent value="syllabus" className="pt-4">
              <SyllabusEditor
                key={JSON.stringify(course.modules)}
                courseId={course.id}
                modules={course.modules}
                onSaved={res.reload}
              />
            </TabsContent>
            <TabsContent value="students" className="pt-4">
              <StudentsAttendance courseId={course.id} />
            </TabsContent>
            <TabsContent value="details" className="pt-4">
              <Section title="Course details">
                <CourseForm
                  key={JSON.stringify(course)}
                  initial={course}
                  submitLabel="Save details"
                  onSaved={() => {
                    toast.add({ title: "Details saved" })
                    res.reload()
                  }}
                />
              </Section>
            </TabsContent>
          </Tabs>
        </>
      )}
    </div>
  )
}
