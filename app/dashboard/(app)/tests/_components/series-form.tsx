"use client"

import { useState } from "react"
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
import { Badge } from "@/components/ui/badge"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { teacherApi } from "@/lib/client"
import { loadExams, type TeacherTest } from "../_lib/api"

function toList(v: unknown): string[] {
  if (Array.isArray(v)) return v.map(String)
  if (typeof v === "string" && v.trim()) {
    try {
      const parsed = JSON.parse(v)
      if (Array.isArray(parsed)) return parsed.map(String)
    } catch {}
    return [v]
  }
  return []
}

const lines = (s: string) =>
  s
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean)

export function examNamesOf(t: TeacherTest): string[] {
  const fromExams = (t.exams ?? [])
    .map((e) => e.examName ?? e.name ?? "")
    .filter(Boolean)
  if (fromExams.length) return fromExams
  return t.examName ? [t.examName] : []
}

// Create (no `test`) or edit a test series' details, price and storefront copy.
export function SeriesForm({
  test,
  onSaved,
}: {
  test?: TeacherTest
  onSaved: (saved: { id: number }) => void
}) {
  const exams = useLoad(loadExams, [])
  const [f, setF] = useState(() => ({
    title: test?.title ?? "",
    description: test?.description ?? "",
    longDescription: test?.longDescription ?? "",
    examNames: test ? examNamesOf(test) : ([] as string[]),
    examDraft: "",
    languages: (test?.languages?.length
      ? test.languages
      : test?.language
        ? [test.language]
        : ["English"]
    ).join(", "),
    isFree: !!test?.isFree,
    price: String(test?.price ?? 0),
    discountPrice:
      test?.discountPrice == null ? "" : String(test.discountPrice),
    thumbnailUrl: test?.thumbnailUrl ?? "",
    thumbnailFileId: test?.thumbnailFileId ?? "",
    introVideoUrl: test?.introVideoUrl ?? "",
    whatYouLearn: toList(test?.whatYouLearn).join("\n"),
    requirements: toList(test?.requirements).join("\n"),
    visibility: "public",
  }))
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) =>
    setF((p) => ({ ...p, [k]: v }))
  const { busy, error, run } = useAction()

  const addExam = () => {
    const name = f.examDraft.trim()
    if (!name || f.examNames.includes(name) || f.examNames.length >= 5) return
    setF((p) => ({ ...p, examNames: [...p.examNames, name], examDraft: "" }))
  }

  const submit = async () => {
    const languages = f.languages
      .split(",")
      .map((l) => l.trim())
      .filter(Boolean)
    const body = {
      title: f.title.trim(),
      description: f.description.trim(),
      longDescription: f.longDescription.trim() || null,
      examName: f.examNames[0] ?? null,
      examNames: f.examNames,
      languages,
      isFree: f.isFree,
      price: f.isFree ? 0 : Number(f.price || 0),
      discountPrice:
        f.isFree || f.discountPrice === "" ? null : Number(f.discountPrice),
      thumbnailUrl: f.thumbnailUrl || null,
      thumbnailFileId: f.thumbnailFileId || null,
      introVideoUrl: f.introVideoUrl.trim() || null,
      whatYouLearn: lines(f.whatYouLearn),
      requirements: lines(f.requirements),
    }
    const saved = test
      ? await teacherApi<{ id: number }>("teacher/tests/update", {
          testId: test.id,
          ...body,
        })
      : await teacherApi<{ id: number }>("teacher/tests/create", {
          ...body,
          visibility: f.visibility,
        })
    onSaved(saved)
  }

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        run(submit)
      }}
    >
      <Field label="Title">
        <Input
          value={f.title}
          onChange={(e) => set("title", e.target.value)}
          required
          minLength={3}
        />
      </Field>
      <Field
        label="Short description"
        hint={`${f.description.length}/200 characters, at least 10`}
      >
        <Textarea
          rows={2}
          maxLength={200}
          value={f.description}
          onChange={(e) => set("description", e.target.value)}
        />
      </Field>

      <div className="flex flex-col gap-2">
        <Label htmlFor="sf-exam">Exams (up to 5, first is primary)</Label>
        <div className="flex flex-wrap gap-2">
          {f.examNames.map((n) => (
            <Badge key={n} variant="secondary">
              {n}
              <button
                type="button"
                aria-label={`Remove ${n}`}
                className="ms-1"
                onClick={() =>
                  set(
                    "examNames",
                    f.examNames.filter((x) => x !== n)
                  )
                }
              >
                x
              </button>
            </Badge>
          ))}
        </div>
        <div className="flex gap-2">
          <Input
            id="sf-exam"
            list="sf-exam-list"
            placeholder="Type or pick an exam"
            value={f.examDraft}
            onChange={(e) => set("examDraft", e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault()
                addExam()
              }
            }}
          />
          <datalist id="sf-exam-list">
            {(exams.data ?? []).map((x) => (
              <option key={x.id} value={x.examName}>
                {x.fullName ?? ""}
              </option>
            ))}
          </datalist>
          <Button type="button" variant="outline" onClick={addExam}>
            Add
          </Button>
        </div>
      </div>

      <Field label="Languages" hint="Comma separated, e.g. English, Hindi">
        <Input
          value={f.languages}
          onChange={(e) => set("languages", e.target.value)}
        />
      </Field>

      <div className="flex items-center gap-2">
        <Switch
          id="sf-free"
          checked={f.isFree}
          onCheckedChange={(v) => set("isFree", v)}
        />
        <Label htmlFor="sf-free">Free series</Label>
      </div>
      {!f.isFree && (
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Price (Rs)">
            <Input
              type="number"
              min={0}
              value={f.price}
              onChange={(e) => set("price", e.target.value)}
            />
          </Field>
          <Field label="Discounted price (Rs)" hint="Optional">
            <Input
              type="number"
              min={0}
              value={f.discountPrice}
              onChange={(e) => set("discountPrice", e.target.value)}
            />
          </Field>
        </div>
      )}

      <div className="flex flex-col gap-2">
        <Label>Thumbnail</Label>
        {f.thumbnailUrl && (
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={f.thumbnailUrl}
              alt="Thumbnail"
              className="h-20 rounded-md border object-cover"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                setF((p) => ({ ...p, thumbnailUrl: "", thumbnailFileId: "" }))
              }
            >
              Remove
            </Button>
          </div>
        )}
        <FileInput
          folder="test-thumbnails"
          accept="image/*"
          label="Thumbnail"
          onUploaded={(u) =>
            setF((p) => ({
              ...p,
              thumbnailUrl: u.publicUrl,
              thumbnailFileId: u.key,
            }))
          }
        />
      </div>

      <Field label="Intro video URL" hint="Optional">
        <Input
          type="url"
          value={f.introVideoUrl}
          onChange={(e) => set("introVideoUrl", e.target.value)}
        />
      </Field>
      <Field label="What students will master" hint="One point per line">
        <Textarea
          value={f.whatYouLearn}
          onChange={(e) => set("whatYouLearn", e.target.value)}
        />
      </Field>
      <Field label="Requirements" hint="One point per line">
        <Textarea
          value={f.requirements}
          onChange={(e) => set("requirements", e.target.value)}
        />
      </Field>
      <Field label="Full description (HTML allowed)">
        <Textarea
          rows={6}
          value={f.longDescription}
          onChange={(e) => set("longDescription", e.target.value)}
        />
      </Field>
      {!test && (
        <Field label="Visibility">
          <Select
            value={f.visibility}
            onChange={(e) => set("visibility", e.target.value)}
            options={[
              { value: "public", label: "Public - listed everywhere" },
              { value: "unlisted", label: "Unlisted - only with the link" },
            ]}
          />
        </Field>
      )}

      <ErrorText>{error}</ErrorText>
      <div>
        <Button type="submit" disabled={busy}>
          {busy ? "Saving..." : test ? "Save details" : "Create series"}
        </Button>
      </div>
    </form>
  )
}
