"use client"

import { useState } from "react"
import {
  Button,
  Checkbox,
  ErrorText,
  Field,
  FileInput,
  Input,
  Select,
  Textarea,
  useAction,
} from "@/components/dash"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { toast } from "@/components/ui/toast"
import {
  LESSON_TYPES,
  coursesApi,
  type Lesson,
  type LessonInput,
  type LessonType,
} from "./api"
import { EditorImageInput } from "./editor-image"
import { QuizEditor, parseQuiz, type QuizQuestion } from "./quiz-editor"

function initial(lesson?: Lesson): LessonInput {
  return lesson
    ? {
        title: lesson.title,
        contentType: lesson.contentType,
        contentUrl: lesson.contentUrl,
        contentFileId: lesson.contentFileId,
        textContent: lesson.textContent,
        durationMinutes: lesson.durationMinutes,
        isPreview: lesson.isPreview,
        description: lesson.description,
      }
    : {
        title: "",
        contentType: "video",
        contentUrl: null,
        contentFileId: null,
        textContent: null,
        durationMinutes: null,
        isPreview: false,
        description: null,
      }
}

function LessonForm({
  courseId,
  sectionId,
  lesson,
  courseIsFree,
  onDone,
}: {
  courseId: number
  sectionId: number
  lesson?: Lesson
  courseIsFree: boolean
  onDone: () => void
}) {
  const action = useAction()
  const [v, setV] = useState<LessonInput>(() => initial(lesson))
  const [quiz, setQuiz] = useState<QuizQuestion[]>(() =>
    lesson?.contentType === "quiz" ? parseQuiz(lesson.textContent) : []
  )
  const set = (p: Partial<LessonInput>) => setV((x) => ({ ...x, ...p }))

  const changeType = (contentType: LessonType) =>
    set({
      contentType,
      contentUrl: null,
      contentFileId: null,
      textContent: null,
      durationMinutes: null,
    })

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const body: LessonInput = {
      ...v,
      title: v.title.trim(),
      description: v.description?.trim() || null,
      textContent:
        v.contentType === "quiz"
          ? JSON.stringify({ questions: quiz })
          : v.textContent,
      isPreview: courseIsFree ? false : v.isPreview,
    }
    if (
      (v.contentType === "video" || v.contentType === "pdf") &&
      !v.contentUrl
    ) {
      action.setError(
        v.contentType === "video"
          ? "Add the video first: upload one or paste a YouTube link."
          : "Upload the PDF first."
      )
      return
    }
    const res = await action.run(() =>
      lesson
        ? coursesApi.updateLesson(lesson.id, body)
        : coursesApi.createLesson(sectionId, body)
    )
    if (!res) return
    toast.add({ title: lesson ? "Lesson saved" : "Lesson added" })
    onDone()
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <Field label="Lesson title">
        <Input
          required
          value={v.title}
          onChange={(e) => set({ title: e.target.value })}
        />
      </Field>
      <Field label="Lesson type" hint="Changing the type clears its content.">
        <Select
          value={v.contentType}
          onChange={(e) => changeType(e.target.value as LessonType)}
          options={LESSON_TYPES}
        />
      </Field>

      {v.contentType === "video" && (
        <>
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium">Video file</span>
            {v.contentUrl && (
              <p className="text-xs break-all text-muted-foreground">
                Current: {v.contentUrl}
              </p>
            )}
            <FileInput
              folder={`course/${courseId}`}
              accept="video/*"
              label="Upload video"
              onUploaded={(f) =>
                set({ contentUrl: f.publicUrl, contentFileId: f.key })
              }
            />
          </div>
          <Field
            label="Or a YouTube link"
            hint="Pasting a link replaces an uploaded file."
          >
            <Input
              type="url"
              placeholder="https://www.youtube.com/watch?v=..."
              value={v.contentFileId ? "" : (v.contentUrl ?? "")}
              onChange={(e) =>
                set({ contentUrl: e.target.value || null, contentFileId: null })
              }
            />
          </Field>
          <Field label="Length in minutes">
            <Input
              type="number"
              min={0}
              value={v.durationMinutes ?? ""}
              onChange={(e) =>
                set({
                  durationMinutes:
                    e.target.value === ""
                      ? null
                      : parseInt(e.target.value, 10) || 0,
                })
              }
            />
          </Field>
        </>
      )}

      {v.contentType === "pdf" && (
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium">PDF file</span>
          {v.contentUrl && (
            <a
              href={v.contentUrl}
              target="_blank"
              rel="noreferrer"
              className="text-xs break-all underline"
            >
              Open current PDF
            </a>
          )}
          <FileInput
            folder={`course/${courseId}`}
            accept="application/pdf"
            label="Upload PDF"
            onUploaded={(f) =>
              set({ contentUrl: f.publicUrl, contentFileId: f.key })
            }
          />
        </div>
      )}

      {v.contentType === "text" && (
        <>
          <Field label="Lesson text (HTML)">
            <Textarea
              rows={10}
              value={v.textContent ?? ""}
              onChange={(e) => set({ textContent: e.target.value || null })}
            />
          </Field>
          <EditorImageInput
            onInsert={(html) =>
              setV((x) => ({ ...x, textContent: (x.textContent ?? "") + html }))
            }
          />
        </>
      )}

      {v.contentType === "quiz" && (
        <QuizEditor questions={quiz} onChange={setQuiz} />
      )}

      <Field label="Short note (optional)">
        <Textarea
          rows={2}
          value={v.description ?? ""}
          onChange={(e) => set({ description: e.target.value })}
        />
      </Field>

      {!courseIsFree && (
        <Checkbox
          label="Free preview (anyone can open this lesson without enrolling)"
          checked={v.isPreview}
          onCheckedChange={(checked) => set({ isPreview: checked })}
        />
      )}

      <ErrorText>{action.error}</ErrorText>
      <DialogFooter>
        <Button type="submit" disabled={action.busy}>
          {action.busy ? "Saving..." : lesson ? "Save lesson" : "Add lesson"}
        </Button>
      </DialogFooter>
    </form>
  )
}

export function LessonDialog({
  courseId,
  sectionId,
  lesson,
  courseIsFree,
  onSaved,
}: {
  courseId: number
  sectionId: number
  lesson?: Lesson
  courseIsFree: boolean
  onSaved: () => void
}) {
  const [open, setOpen] = useState(false)
  return (
    <Dialog open={open} onOpenChange={(o) => setOpen(o)}>
      <DialogTrigger
        render={<Button size="sm" variant={lesson ? "outline" : "default"} />}
      >
        {lesson ? "Edit" : "Add lesson"}
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{lesson ? "Edit lesson" : "Add lesson"}</DialogTitle>
          <DialogDescription>
            Video, PDF, text or quiz. Uploads finish before you can save.
          </DialogDescription>
        </DialogHeader>
        {open && (
          <LessonForm
            courseId={courseId}
            sectionId={sectionId}
            lesson={lesson}
            courseIsFree={courseIsFree}
            onDone={() => {
              setOpen(false)
              onSaved()
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
