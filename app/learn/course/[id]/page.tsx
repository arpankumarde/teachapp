"use client"

import { CheckCircle2Icon, CircleIcon } from "lucide-react"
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
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Item, ItemContent, ItemMedia, ItemTitle } from "@/components/ui/item"
import { Progress } from "@/components/ui/progress"
import { qs, studentApi } from "@/lib/client"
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

type ProgressRes = {
  completionPercentage: number
  completedLessonIds: number[]
}

export default function CoursePlayerPage() {
  const { id } = useParams<{ id: string }>()
  const courseId = Number(id)
  const guard = useGuard()
  const action = useAction()
  const [selectedId, setSelectedId] = useState<number | null>(null)

  const { data, error, loading, setData } = useStudentLoad(async () => {
    const [lessons, progress] = await Promise.all([
      studentApi<LessonsRes>(`student/course/lessons${qs({ courseId })}`),
      studentApi<ProgressRes>(`student/course/progress${qs({ courseId })}`),
    ])
    return { ...lessons, progress }
  }, [courseId])

  if (loading) return <Loading />
  if (error || !data)
    return <ErrorText>{error ?? "Course not found"}</ErrorText>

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
      if (!prev) return prev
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
                        {done.has(l.id) ? (
                          <CheckCircle2Icon className="text-primary" />
                        ) : (
                          <CircleIcon className="text-muted-foreground" />
                        )}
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
