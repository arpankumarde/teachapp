"use client"

import { useParams } from "next/navigation"
import { useState } from "react"
import {
  Button,
  Empty,
  ErrorText,
  Loading,
  PageTitle,
  useAction,
} from "@/components/dash"
import { Bubble } from "@/components/site/bubbles"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Item, ItemContent, ItemMedia, ItemTitle } from "@/components/ui/item"
import { Progress } from "@/components/ui/progress"
import { qs, studentApi } from "@/lib/client"
import { hasEnded } from "@/lib/plans"
import { AccessNote } from "../../_components/access-note"
import { ReviewButton } from "../../_components/review"
import { saleHref, useScope } from "../../_lib/scope"
import { useGuard, useStudentLoad } from "../../_lib/student"
import { LessonView, type Lesson } from "./lesson-view"

type CourseSection = {
  id: number
  title: string
  orderIndex: number
  lessons: Lesson[]
}

type LessonsRes = {
  course: { id: number; title: string }
  sections: CourseSection[]
}

type Enrolment = {
  id: number
  slug: string
  title: string
  accessExpiresAt: string | null
  hasReviewed: boolean
  reviewRating: number | null
  reviewText: string | null
}

type ProgressRes = {
  completionPercentage: number
  completedLessonIds: number[]
}

export default function CoursePlayerPage() {
  const { id } = useParams<{ id: string }>()
  const courseId = Number(id)
  const scope = useScope()
  const guard = useGuard()
  const action = useAction()
  const [selectedId, setSelectedId] = useState<number | null>(null)

  const { data, error, loading, setData } = useStudentLoad(async () => {
    const [content, enrolment] = await Promise.all([
      Promise.all([
        studentApi<LessonsRes>(`student/course/lessons${qs({ courseId })}`),
        studentApi<ProgressRes>(`student/course/progress${qs({ courseId })}`),
      ]).catch((e: unknown) => ({ failed: e })),
      studentApi<{ enrolledCourses: Enrolment[] }>("student/enrolled-courses")
        .then((r) => r.enrolledCourses.find((c) => c.id === courseId) ?? null)
        .catch(() => null),
    ])
    // Lessons are refused once access has ended; the page then offers to renew it.
    if (enrolment && hasEnded(enrolment.accessExpiresAt))
      return {
        course: { id: courseId, title: enrolment.title },
        sections: [],
        progress: null,
        enrolment,
      }
    if ("failed" in content) throw content.failed
    const [lessons, progress] = content
    return { ...lessons, progress, enrolment }
  }, [courseId])

  if (loading) return <Loading />
  if (error || !data)
    return <ErrorText>{error ?? "Course not found"}</ErrorText>

  const { enrolment } = data
  const note = enrolment && (
    <AccessNote
      expiresAt={enrolment.accessExpiresAt}
      storeHref={saleHref(scope, "course", enrolment)}
    />
  )
  if (!data.progress)
    return (
      <>
        <PageTitle>{data.course.title}</PageTitle>
        {note}
      </>
    )

  const sections = [...data.sections].sort(
    (a, b) => a.orderIndex - b.orderIndex
  )
  const lessons = sections.flatMap((s) =>
    [...s.lessons].sort((a, b) => a.orderIndex - b.orderIndex)
  )
  const done = new Set(data.progress.completedLessonIds)
  const index = Math.max(
    0,
    lessons.findIndex((l) => l.id === selectedId)
  )
  const current = lessons[index] ?? null

  async function toggleDone(lesson: Lesson) {
    const isDone = done.has(lesson.id)
    const res = await action.run(() =>
      guard(() =>
        studentApi<{ completionPercentage: number }>(
          isDone
            ? "student/course/mark-incomplete"
            : "student/course/mark-complete",
          { lessonId: lesson.id }
        )
      )
    )
    if (!res) return
    setData((prev) => {
      if (!prev?.progress) return prev
      const ids = prev.progress.completedLessonIds.filter(
        (x) => x !== lesson.id
      )
      if (!isDone) ids.push(lesson.id)
      return {
        ...prev,
        progress: {
          completedLessonIds: ids,
          completionPercentage: res.completionPercentage,
        },
      }
    })
  }

  return (
    <div className="flex flex-col gap-4">
      <PageTitle>{data.course.title}</PageTitle>
      <Progress value={Math.round(data.progress.completionPercentage)}>
        <span className="text-sm text-muted-foreground">
          {Math.round(data.progress.completionPercentage)}% complete
        </span>
      </Progress>
      {note}
      {enrolment && (
        <ReviewButton
          kind="course"
          id={courseId}
          title={data.course.title}
          given={
            enrolment.hasReviewed
              ? { rating: enrolment.reviewRating, text: enrolment.reviewText }
              : null
          }
        />
      )}

      <div className="grid gap-4 md:grid-cols-[300px_1fr]">
        <div className="flex flex-col gap-3">
          {sections.length === 0 && <Empty>No lessons yet.</Empty>}
          {sections.map((s) => (
            <Card key={s.id} size="sm">
              <CardHeader>
                <CardTitle>{s.title}</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-1 px-2">
                {[...s.lessons]
                  .sort((a, b) => a.orderIndex - b.orderIndex)
                  .map((l) => (
                    <Item
                      key={l.id}
                      size="xs"
                      variant={current?.id === l.id ? "muted" : "default"}
                      render={
                        <button
                          type="button"
                          onClick={() => setSelectedId(l.id)}
                        />
                      }
                      className="text-start"
                    >
                      <ItemMedia variant="icon">
                        <Bubble filled={done.has(l.id)} />
                        <span className="sr-only">
                          {done.has(l.id) ? "Done" : "Not done"}
                        </span>
                      </ItemMedia>
                      <ItemContent>
                        <ItemTitle>{l.title}</ItemTitle>
                      </ItemContent>
                      <Badge variant="outline">{l.contentType}</Badge>
                    </Item>
                  ))}
              </CardContent>
            </Card>
          ))}
        </div>

        {current && (
          <Card>
            <CardHeader>
              <CardTitle>{current.title}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <LessonView
                key={current.id}
                courseId={courseId}
                lesson={current}
              />
              <ErrorText>{action.error}</ErrorText>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  disabled={index === 0}
                  onClick={() => setSelectedId(lessons[index - 1].id)}
                >
                  Previous
                </Button>
                <Button
                  variant={done.has(current.id) ? "outline" : "default"}
                  disabled={action.busy}
                  onClick={() => toggleDone(current)}
                >
                  {done.has(current.id) ? "Mark as not done" : "Mark complete"}
                </Button>
                <Button
                  variant="outline"
                  disabled={index >= lessons.length - 1}
                  onClick={() => setSelectedId(lessons[index + 1].id)}
                >
                  Next
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
