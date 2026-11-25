"use client"

import { ArrowDownIcon, ArrowUpIcon } from "lucide-react"
import { useState } from "react"
import {
  Button,
  ConfirmButton,
  Empty,
  ErrorText,
  Field,
  Input,
  Textarea,
  useAction,
} from "@/components/dash"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from "@/components/ui/item"
import { toast } from "@/components/ui/toast"
import {
  LESSON_TYPES,
  coursesApi,
  type CourseDetails,
  type CourseSection,
  type Lesson,
} from "./api"
import { LessonDialog } from "./lesson-dialog"

function move<T extends { id: number }>(list: T[], index: number, by: number) {
  const ids = list.map((x) => x.id)
  const to = index + by
  if (to < 0 || to >= ids.length) return null
  ;[ids[index], ids[to]] = [ids[to], ids[index]]
  return ids
}

function SectionDialog({
  courseId,
  section,
  onSaved,
}: {
  courseId: number
  section?: CourseSection
  onSaved: () => void
}) {
  const action = useAction()
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState(section?.title ?? "")
  const [description, setDescription] = useState(section?.description ?? "")

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const res = await action.run(() =>
      section
        ? coursesApi.updateSection(section.id, title.trim(), description)
        : coursesApi.createSection(courseId, title.trim(), description)
    )
    if (!res) return
    toast.add({ title: section ? "Section saved" : "Section added" })
    setOpen(false)
    if (!section) {
      setTitle("")
      setDescription("")
    }
    onSaved()
  }

  return (
    <Dialog open={open} onOpenChange={(o) => setOpen(o)}>
      <DialogTrigger
        render={<Button size="sm" variant={section ? "outline" : "default"} />}
      >
        {section ? "Rename" : "Add section"}
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={submit} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>
              {section ? "Edit section" : "Add section"}
            </DialogTitle>
          </DialogHeader>
          <Field label="Section title">
            <Input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </Field>
          <Field label="Description (optional)">
            <Textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </Field>
          <ErrorText>{action.error}</ErrorText>
          <DialogFooter>
            <Button type="submit" disabled={action.busy}>
              {action.busy ? "Saving..." : "Save section"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function lessonMeta(l: Lesson) {
  const parts = [
    LESSON_TYPES.find((t) => t.value === l.contentType)?.label ?? l.contentType,
  ]
  if (l.durationMinutes) parts.push(`${l.durationMinutes} min`)
  if (l.gumletStatus === "submitted") parts.push("video processing")
  if (l.gumletStatus === "failed") parts.push("video processing failed")
  return parts.join(" - ")
}

export function ContentManager({
  course,
  onChanged,
}: {
  course: CourseDetails
  onChanged: () => void
}) {
  const action = useAction()
  const sections = [...course.sections].sort(
    (a, b) => a.orderIndex - b.orderIndex
  )
  const courseIsFree = course.price === 0

  const reorderSections = async (index: number, by: number) => {
    const ids = move(sections, index, by)
    if (!ids) return
    if (await action.run(() => coursesApi.reorderSections(course.id, ids)))
      onChanged()
  }

  const reorderLessons = async (
    section: CourseSection,
    lessons: Lesson[],
    index: number,
    by: number
  ) => {
    const ids = move(lessons, index, by)
    if (!ids) return
    if (await action.run(() => coursesApi.reorderLessons(section.id, ids)))
      onChanged()
  }

  const removeSection = async (s: CourseSection) => {
    if (await action.run(() => coursesApi.deleteSection(s.id))) {
      toast.add({ title: "Section deleted", description: s.title })
      onChanged()
    }
  }

  const removeLesson = async (l: Lesson) => {
    if (await action.run(() => coursesApi.deleteLesson(l.id))) {
      toast.add({ title: "Lesson deleted", description: l.title })
      onChanged()
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <p className="me-auto text-sm text-muted-foreground">
          {course.sectionsCount} sections, {course.lessonsCount} lessons. A
          course needs at least one video lesson to publish.
        </p>
        <SectionDialog courseId={course.id} onSaved={onChanged} />
      </div>
      <ErrorText>{action.error}</ErrorText>
      {sections.length === 0 && (
        <Empty>No sections yet. Add a section, then add lessons to it.</Empty>
      )}
      {sections.map((s, si) => {
        const lessons = [...s.lessons].sort(
          (a, b) => a.orderIndex - b.orderIndex
        )
        return (
          <Card key={s.id} size="sm">
            <CardHeader>
              <CardTitle>
                {si + 1}. {s.title}
              </CardTitle>
              {s.description && (
                <CardDescription>{s.description}</CardDescription>
              )}
              <CardAction className="flex flex-wrap gap-1">
                <Button
                  size="icon-sm"
                  variant="outline"
                  aria-label="Move section up"
                  disabled={action.busy || si === 0}
                  onClick={() => reorderSections(si, -1)}
                >
                  <ArrowUpIcon />
                </Button>
                <Button
                  size="icon-sm"
                  variant="outline"
                  aria-label="Move section down"
                  disabled={action.busy || si === sections.length - 1}
                  onClick={() => reorderSections(si, 1)}
                >
                  <ArrowDownIcon />
                </Button>
                <SectionDialog
                  courseId={course.id}
                  section={s}
                  onSaved={onChanged}
                />
                <ConfirmButton
                  disabled={action.busy}
                  message={`Delete section "${s.title}" and all its lessons?`}
                  onConfirm={() => removeSection(s)}
                >
                  Delete
                </ConfirmButton>
              </CardAction>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {lessons.length === 0 ? (
                <Empty>No lessons in this section.</Empty>
              ) : (
                <ItemGroup className="gap-2">
                  {lessons.map((l, li) => (
                    <Item key={l.id} variant="outline" size="sm">
                      <ItemContent>
                        <ItemTitle>
                          {li + 1}. {l.title}
                          {l.isPreview && (
                            <Badge variant="secondary">Free preview</Badge>
                          )}
                        </ItemTitle>
                        <ItemDescription>{lessonMeta(l)}</ItemDescription>
                      </ItemContent>
                      <ItemActions className="flex-wrap">
                        <Button
                          size="icon-sm"
                          variant="outline"
                          aria-label="Move lesson up"
                          disabled={action.busy || li === 0}
                          onClick={() => reorderLessons(s, lessons, li, -1)}
                        >
                          <ArrowUpIcon />
                        </Button>
                        <Button
                          size="icon-sm"
                          variant="outline"
                          aria-label="Move lesson down"
                          disabled={action.busy || li === lessons.length - 1}
                          onClick={() => reorderLessons(s, lessons, li, 1)}
                        >
                          <ArrowDownIcon />
                        </Button>
                        <LessonDialog
                          courseId={course.id}
                          sectionId={s.id}
                          lesson={l}
                          courseIsFree={courseIsFree}
                          onSaved={onChanged}
                        />
                        <ConfirmButton
                          disabled={action.busy}
                          message={`Delete lesson "${l.title}"?`}
                          onConfirm={() => removeLesson(l)}
                        >
                          Delete
                        </ConfirmButton>
                      </ItemActions>
                    </Item>
                  ))}
                </ItemGroup>
              )}
              <div>
                <LessonDialog
                  courseId={course.id}
                  sectionId={s.id}
                  courseIsFree={courseIsFree}
                  onSaved={onChanged}
                />
              </div>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
