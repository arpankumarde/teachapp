"use client"

import { XIcon } from "lucide-react"
import { useState } from "react"
import {
  Button,
  ErrorText,
  Field,
  FileInput,
  Input,
  Section,
  Select,
  Textarea,
  useAction,
  useLoad,
} from "@/components/dash"
import { Badge } from "@/components/ui/badge"
import { toast } from "@/components/ui/toast"
import { LEVELS, coursesApi, type CourseDetails, type CourseLevel } from "./api"
import { EditorImageInput } from "./editor-image"

const MAX_EXAMS = 5

export function DetailsForm({
  course,
  onSaved,
}: {
  course: CourseDetails
  onSaved: () => void
}) {
  const action = useAction()
  const examOptions = useLoad(() => coursesApi.examNames())
  const [title, setTitle] = useState(course.title)
  const [description, setDescription] = useState(course.description ?? "")
  const [level, setLevel] = useState<CourseLevel>(course.level)
  const [price, setPrice] = useState(String(course.price))
  const [discount, setDiscount] = useState(
    course.discountPrice === null ? "" : String(course.discountPrice)
  )
  const [languages, setLanguages] = useState(
    (course.languages?.length
      ? course.languages
      : course.language
        ? [course.language]
        : []
    ).join(", ")
  )
  const [exams, setExams] = useState<string[]>(
    course.exams?.length
      ? course.exams.map((e) => e.examName)
      : course.examName
        ? [course.examName]
        : []
  )
  const [examPick, setExamPick] = useState("")
  const [thumb, setThumb] = useState({
    url: course.thumbnailImageUrl,
    key: course.thumbnailImageFileId,
  })
  const [video, setVideo] = useState({
    url: course.introVideoUrl,
    key: course.introVideoFileId,
  })

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    const priceNum = Number(price) || 0
    const res = await action.run(() =>
      coursesApi.update(course.id, {
        title: title.trim(),
        description,
        level,
        price: priceNum,
        discountPrice:
          priceNum > 0 && discount !== "" ? Number(discount) : null,
        thumbnailImageUrl: thumb.url,
        thumbnailImageFileId: thumb.key,
        introVideoUrl: video.url,
        introVideoFileId: video.key,
        languages: languages
          .split(",")
          .map((l) => l.trim())
          .filter(Boolean),
        examNames: exams,
        examName: exams[0] ?? null,
      })
    )
    if (!res) return
    toast.add({ title: "Course details saved" })
    onSaved()
  }

  const available = (examOptions.data ?? []).filter((n) => !exams.includes(n))

  return (
    <form onSubmit={save} className="flex flex-col gap-0">
      <Section title="About the course">
        <Field label="Title">
          <Input
            required
            minLength={3}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </Field>
        <Field
          label="Description (HTML)"
          hint="Needed before you publish. Students read it before they enrol."
        >
          <Textarea
            rows={8}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </Field>
        <EditorImageInput
          onInsert={(html) => setDescription((d) => d + html)}
        />
      </Section>

      <Section title="Cover">
        <p className="text-sm text-muted-foreground">
          Add a cover image, an intro video, or both. One is needed to publish.
        </p>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium">Cover image (16:9)</span>
            {thumb.url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={thumb.url}
                alt="Course cover"
                className="aspect-video w-full rounded-lg border object-cover"
              />
            )}
            <FileInput
              folder={`course/${course.id}`}
              accept=".jpg,.jpeg,.png"
              label="Upload cover image"
              onUploaded={(f) => setThumb({ url: f.publicUrl, key: f.key })}
            />
            {thumb.url && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setThumb({ url: null, key: null })}
              >
                Remove cover image
              </Button>
            )}
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium">Intro video</span>
            {video.url && (
              <video
                src={video.url}
                controls
                className="aspect-video w-full rounded-lg border bg-black"
              />
            )}
            <FileInput
              folder={`course/${course.id}`}
              accept="video/mp4,video/webm,video/quicktime,video/x-msvideo,video/x-flv"
              label="Upload intro video"
              onUploaded={(f) => setVideo({ url: f.publicUrl, key: f.key })}
            />
            {video.url && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setVideo({ url: null, key: null })}
              >
                Remove intro video
              </Button>
            )}
          </div>
        </div>
      </Section>

      <Section title="Price and audience">
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Price (Rs)" hint="0 makes the course free.">
            <Input
              type="number"
              min={0}
              step="0.01"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
            />
          </Field>
          <Field
            label="Discounted price (Rs)"
            hint="Optional. Students pay this, with the price struck through."
          >
            <Input
              type="number"
              min={0}
              step="0.01"
              disabled={!(Number(price) > 0)}
              value={discount}
              onChange={(e) => setDiscount(e.target.value)}
            />
          </Field>
          <Field label="Level">
            <Select
              value={level}
              onChange={(e) => setLevel(e.target.value as CourseLevel)}
              options={LEVELS}
            />
          </Field>
          <Field label="Languages" hint="Comma separated, e.g. English, Hindi">
            <Input
              value={languages}
              onChange={(e) => setLanguages(e.target.value)}
            />
          </Field>
        </div>
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium">
            Exams (up to {MAX_EXAMS}, first is the primary)
          </span>
          <div className="flex flex-wrap gap-2">
            {exams.length === 0 && (
              <span className="text-sm text-muted-foreground">
                No exams picked.
              </span>
            )}
            {exams.map((name) => (
              <Badge key={name} variant="secondary">
                {name}
                <Button
                  type="button"
                  size="icon-xs"
                  variant="ghost"
                  aria-label={`Remove ${name}`}
                  onClick={() => setExams((x) => x.filter((n) => n !== name))}
                >
                  <XIcon />
                </Button>
              </Badge>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <div className="min-w-64 flex-1">
              <Select
                aria-label="Exam"
                value={examPick}
                disabled={exams.length >= MAX_EXAMS || examOptions.loading}
                onChange={(e) => setExamPick(e.target.value)}
                options={[
                  {
                    value: "",
                    label: examOptions.loading
                      ? "Loading exams..."
                      : "Choose an exam",
                  },
                  ...available.map((n) => ({ value: n, label: n })),
                ]}
              />
            </div>
            <Button
              type="button"
              variant="outline"
              disabled={!examPick || exams.length >= MAX_EXAMS}
              onClick={() => {
                setExams((x) => [...x, examPick])
                setExamPick("")
              }}
            >
              Add exam
            </Button>
          </div>
          <ErrorText>{examOptions.error}</ErrorText>
        </div>
      </Section>

      <ErrorText>{action.error}</ErrorText>
      <div className="mt-2 flex gap-2">
        <Button type="submit" disabled={action.busy}>
          {action.busy ? "Saving..." : "Save details"}
        </Button>
      </div>
    </form>
  )
}
