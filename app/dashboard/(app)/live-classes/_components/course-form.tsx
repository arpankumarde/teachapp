"use client"

import { useState } from "react"
import { teacherApi } from "@/lib/client"
import {
  Button,
  ErrorText,
  Field,
  FileInput,
  Input,
  Select,
  Textarea,
  useAction,
  useLoad,
} from "@/components/dash"
import { isoToIstLocal, istLocalToIso } from "./shared"

export type CourseInput = {
  id?: string
  title: string
  description: string
  thumbnailUrl: string | null
  thumbnailFileId: string | null
  examId: number | null
  languages: string[]
  level: "beginner" | "intermediate" | "advanced"
  price: number
  originalPrice: number | null
  seatLimit: number
  registrationDeadline: string | null
  defaultClassMinutes: number
}

const LEVELS = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
]

type Exam = { id: number; examName: string; fullName: string | null }

export function CourseForm({
  initial,
  submitLabel,
  onSaved,
}: {
  initial?: CourseInput
  submitLabel: string
  onSaved: (res: { id: string; slug: string }) => void
}) {
  const action = useAction()
  const exams = useLoad(() =>
    teacherApi<{ exams: Exam[] }>("teacher/exams/list")
  )
  const [title, setTitle] = useState(initial?.title ?? "")
  const [description, setDescription] = useState(initial?.description ?? "")
  const [thumb, setThumb] = useState({
    url: initial?.thumbnailUrl ?? null,
    fileId: initial?.thumbnailFileId ?? null,
  })
  const [examId, setExamId] = useState(String(initial?.examId ?? ""))
  const [languages, setLanguages] = useState(
    (initial?.languages ?? []).join(", ")
  )
  const [level, setLevel] = useState<string>(initial?.level ?? "beginner")
  const [price, setPrice] = useState(String(initial?.price ?? ""))
  const [originalPrice, setOriginalPrice] = useState(
    String(initial?.originalPrice ?? "")
  )
  const [seatLimit, setSeatLimit] = useState(String(initial?.seatLimit ?? "30"))
  const [deadline, setDeadline] = useState(
    initial?.registrationDeadline
      ? isoToIstLocal(initial.registrationDeadline)
      : ""
  )
  const [minutes, setMinutes] = useState(
    String(initial?.defaultClassMinutes ?? "60")
  )

  const save = async () => {
    const res = await action.run(() =>
      teacherApi<{ id: string; slug: string }>("teacher/live-courses/upsert", {
        ...(initial?.id ? { id: initial.id } : {}),
        title: title.trim(),
        description: description.trim(),
        thumbnailUrl: thumb.url,
        thumbnailFileId: thumb.fileId,
        examId: examId ? Number(examId) : null,
        languages: languages
          .split(",")
          .map((l) => l.trim())
          .filter(Boolean),
        level,
        price: Number(price),
        originalPrice: originalPrice ? Number(originalPrice) : null,
        seatLimit: Number(seatLimit),
        registrationDeadline: deadline ? istLocalToIso(deadline) : null,
        defaultClassMinutes: Number(minutes),
      })
    )
    if (res) onSaved(res)
  }

  return (
    <div className="flex flex-col gap-3">
      <Field label="Title">
        <Input value={title} onChange={(e) => setTitle(e.target.value)} />
      </Field>
      <Field label="Description">
        <Textarea
          rows={5}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </Field>
      <Field label="Cover image">
        <FileInput
          folder="live-courses"
          accept="image/*"
          label="Cover image"
          onUploaded={(f) => setThumb({ url: f.publicUrl, fileId: f.key })}
        />
      </Field>
      {thumb.url && (
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={thumb.url}
            alt="Cover"
            className="h-20 rounded-lg border object-cover"
          />
          <Button
            size="sm"
            variant="outline"
            onClick={() => setThumb({ url: null, fileId: null })}
          >
            Remove image
          </Button>
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Exam (optional)">
          <Select
            value={examId}
            onChange={(e) => setExamId(e.target.value)}
            options={[
              { value: "", label: exams.loading ? "Loading..." : "No exam" },
              ...(exams.data?.exams ?? []).map((x) => ({
                value: x.id,
                label: x.fullName
                  ? `${x.examName} - ${x.fullName}`
                  : x.examName,
              })),
            ]}
          />
        </Field>
        <Field label="Level">
          <Select
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            options={LEVELS}
          />
        </Field>
        <Field label="Languages" hint="Comma separated, e.g. Hindi, English">
          <Input
            value={languages}
            onChange={(e) => setLanguages(e.target.value)}
          />
        </Field>
        <Field label="Seats (1 to 100)">
          <Input
            type="number"
            min={1}
            max={100}
            value={seatLimit}
            onChange={(e) => setSeatLimit(e.target.value)}
          />
        </Field>
        <Field label="Price (Rs)">
          <Input
            type="number"
            min={1}
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          />
        </Field>
        <Field label="Original price (optional, higher than price)">
          <Input
            type="number"
            value={originalPrice}
            onChange={(e) => setOriginalPrice(e.target.value)}
          />
        </Field>
        <Field label="Default class length (15 to 300 min)">
          <Input
            type="number"
            min={15}
            max={300}
            value={minutes}
            onChange={(e) => setMinutes(e.target.value)}
          />
        </Field>
        <Field label="Registration deadline (IST, optional)">
          <Input
            type="datetime-local"
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
          />
        </Field>
      </div>
      <ErrorText>{action.error}</ErrorText>
      <div>
        <Button
          disabled={action.busy || title.trim().length < 5 || !price}
          onClick={save}
        >
          {action.busy ? "Saving..." : submitLabel}
        </Button>
      </div>
    </div>
  )
}
