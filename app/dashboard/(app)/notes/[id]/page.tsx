"use client"

import { useParams, useRouter } from "next/navigation"
import { useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Button,
  ConfirmButton,
  ErrorText,
  Field,
  FileInput,
  Input,
  LinkButton,
  Loading,
  PageTitle,
  Section,
  Select,
  Table,
  Textarea,
  useAction,
  useLoad,
} from "@/components/dash"
import { qs, teacherApi } from "@/lib/client"
import {
  ContentPanels,
  StatusBadge,
  confirmBundleUnpublish,
  notify,
  numOrNull,
  splitList,
} from "../../live-tests/_shared/content"

const CATEGORIES = [
  "Study Material",
  "Question Bank",
  "Notes",
  "eBooks",
  "Practice Papers",
  "Reference Material",
  "Other",
]

type FileRow = {
  key: string
  id: number | null
  title: string
  fileUrl: string
  fileId: string | null
  fileSizeBytes: number | null
  pageCount: number | null
  previewEnabled: boolean
  previewPages: number | null
}

type Details = {
  id: number
  title: string
  slug: string
  description: string | null
  shortDescription: string | null
  price: number
  discountPrice: number | null
  category: string | null
  language: string | null
  languages: string[] | null
  tags: string[] | null
  allowDownload: boolean
  thumbnailUrl: string | null
  thumbnailFileId: string | null
  status: string | null
  inReview?: boolean
  exams: { examName: string }[]
  files: Omit<FileRow, "key">[]
}

const isRealFile = (url?: string | null) =>
  !!url && url.trim() !== "" && !url.toLowerCase().includes("placeholder")

let keySeq = 0
const nextKey = () => `f${++keySeq}`

export default function NoteDetailPage() {
  const { id } = useParams<{ id: string }>()
  const productId = Number(id)
  const router = useRouter()
  const act = useAction()

  const details = useLoad(
    () =>
      teacherApi<Details>("teacher/products/details" + qs({ id: productId })),
    [productId]
  )
  const d = details.data

  const publish = async () => {
    const res = await act.run(() =>
      teacherApi<{ message: string; published: boolean }>(
        "teacher/products/publish",
        { id: productId }
      )
    )
    if (res) {
      notify(res.published ? "Published" : "Submitted for review", res.message)
      details.reload()
    }
  }

  const unpublish = async () => {
    const res = await act.run(async () => {
      const confirm = await confirmBundleUnpublish("digital_product", [
        productId,
      ])
      if (confirm === null) return null
      return teacherApi("teacher/products/unpublish", {
        id: productId,
        confirmBundleUnpublish: confirm || undefined,
      })
    })
    if (res) {
      notify("Unpublished")
      details.reload()
    }
  }

  const remove = async () => {
    const res = await act.run(() =>
      teacherApi("teacher/products/delete", { id: productId })
    )
    if (res) {
      notify("Note deleted")
      router.push("/dashboard/notes")
    }
  }

  if (details.loading && !d) return <Loading />
  if (details.error && !d) return <ErrorText>{details.error}</ErrorText>
  if (!d) return null

  const published = d.status === "published"

  return (
    <>
      <PageTitle
        actions={
          <div className="flex flex-wrap gap-2">
            <LinkButton href="/dashboard/notes">Back</LinkButton>
            {!published && !d.inReview && (
              <Button size="sm" disabled={act.busy} onClick={publish}>
                Publish
              </Button>
            )}
            {published && (
              <Button
                size="sm"
                variant="outline"
                disabled={act.busy}
                onClick={unpublish}
              >
                Unpublish
              </Button>
            )}
            <ConfirmButton
              disabled={act.busy}
              message="Delete this note?"
              onConfirm={remove}
            >
              Delete
            </ConfirmButton>
          </div>
        }
      >
        {d.title}
      </PageTitle>
      <div className="mb-4 flex flex-wrap gap-2">
        <StatusBadge status={d.status ?? "draft"} />
        {d.inReview && <Badge variant="secondary">Pending review</Badge>}
      </div>
      <ErrorText>{act.error}</ErrorText>

      <Tabs defaultValue="edit">
        <TabsList>
          <TabsTrigger value="edit">Details and files</TabsTrigger>
          <TabsTrigger value="publishing">Visibility and expiry</TabsTrigger>
        </TabsList>
        <TabsContent value="edit" className="pt-2">
          <NoteForm key={JSON.stringify(d)} d={d} onSaved={details.reload} />
        </TabsContent>
        <TabsContent value="publishing" className="pt-2">
          <ContentPanels
            contentType="digital_product"
            contentId={productId}
            onChange={details.reload}
          />
        </TabsContent>
      </Tabs>
    </>
  )
}

function NoteForm({ d, onSaved }: { d: Details; onSaved: () => void }) {
  const act = useAction()
  const pdfAct = useAction()
  const [f, setF] = useState(() => ({
    title: d.title,
    shortDescription: d.shortDescription ?? "",
    description: d.description ?? "",
    price: String(d.price ?? 0),
    discountPrice: d.discountPrice == null ? "" : String(d.discountPrice),
    category: d.category ?? "",
    languages: (d.languages?.length
      ? d.languages
      : d.language
        ? [d.language]
        : []
    ).join(", "),
    examNames: (d.exams ?? []).map((e) => e.examName).join(", "),
    tags: (d.tags ?? []).join(", "),
    allowDownload: !!d.allowDownload,
    thumbnailUrl: d.thumbnailUrl ?? "",
    thumbnailFileId: d.thumbnailFileId ?? "",
  }))
  const [files, setFiles] = useState<FileRow[]>(() =>
    (d.files ?? [])
      .filter((x) => isRealFile(x.fileUrl))
      .map((x) => ({
        ...x,
        key: nextKey(),
        id: x.id && x.id > 0 ? x.id : null,
        previewEnabled: !!x.previewEnabled,
      }))
  )
  const [pdfText, setPdfText] = useState("")
  const set = (k: keyof typeof f, v: string | boolean) =>
    setF((p) => ({ ...p, [k]: v }))
  const setFile = (key: string, patch: Partial<FileRow>) =>
    setFiles((rows) =>
      rows.map((r) => (r.key === key ? { ...r, ...patch } : r))
    )

  const addFile = async (u: {
    key: string
    publicUrl: string
    name: string
    size: number
  }) => {
    const key = nextKey()
    setFiles((rows) => [
      ...rows,
      {
        key,
        id: null,
        title: u.name.replace(/\.pdf$/i, ""),
        fileUrl: u.publicUrl,
        fileId: u.key,
        fileSizeBytes: u.size,
        pageCount: null,
        previewEnabled: false,
        previewPages: null,
      },
    ])
    const res = await pdfAct.run(() =>
      teacherApi<{ pageCount: number; textPreview: string }>(
        "teacher/products/pdf-page-count",
        { fileUrl: u.publicUrl }
      )
    )
    if (res) {
      setFile(key, { pageCount: res.pageCount })
      if (res.textPreview) setPdfText(res.textPreview)
    } else {
      setFiles((rows) => rows.filter((r) => r.key !== key))
    }
  }

  const recount = async (row: FileRow) => {
    const res = await pdfAct.run(() =>
      teacherApi<{ pageCount: number; textPreview: string }>(
        "teacher/products/pdf-page-count",
        { fileUrl: row.fileUrl }
      )
    )
    if (res) {
      setFile(row.key, { pageCount: res.pageCount })
      if (res.textPreview) setPdfText(res.textPreview)
    }
  }

  const suggest = async () => {
    const res = await pdfAct.run(() =>
      teacherApi<{ category?: string; tags?: string[]; examName?: string }>(
        "teacher/products/analyze-pdf",
        { title: f.title || undefined, extractedText: pdfText.slice(0, 4000) }
      )
    )
    if (res) {
      setF((p) => ({
        ...p,
        category: p.category || res.category || "",
        tags: p.tags || (res.tags ?? []).join(", "),
        examNames: p.examNames || res.examName || "",
      }))
      notify("Suggestions applied", "Review them before saving.")
    }
  }

  const move = (i: number, dir: -1 | 1) =>
    setFiles((rows) => {
      const j = i + dir
      if (j < 0 || j >= rows.length) return rows
      const next = [...rows]
      ;[next[i], next[j]] = [next[j], next[i]]
      return next
    })

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    const payloadFiles = files.map((r) => ({
      id: r.id,
      title: r.title.trim(),
      fileUrl: r.fileUrl,
      fileId: r.fileId,
      fileSizeBytes: r.fileSizeBytes,
      pageCount: r.pageCount,
      previewEnabled: r.previewEnabled,
      previewPages: r.previewEnabled ? r.previewPages : null,
    }))
    const res = await act.run(() =>
      teacherApi("teacher/products/update", {
        id: d.id,
        title: f.title,
        description: f.description,
        shortDescription: f.shortDescription || null,
        price: Number(f.price) || 0,
        discountPrice: Number(f.price) > 0 ? numOrNull(f.discountPrice) : null,
        category: f.category || null,
        languages: splitList(f.languages),
        examNames: splitList(f.examNames),
        examName: splitList(f.examNames)[0] ?? null,
        tags: splitList(f.tags),
        allowDownload: f.allowDownload,
        thumbnailUrl: f.thumbnailUrl || null,
        thumbnailFileId: f.thumbnailFileId || null,
        files: payloadFiles,
        pageCount:
          payloadFiles.reduce((n, x) => n + (x.pageCount || 0), 0) || null,
      })
    )
    if (res) {
      notify("Note saved")
      onSaved()
    }
  }

  return (
    <form onSubmit={save}>
      <Section title="PDF files">
        <p className="text-sm text-muted-foreground">
          PDF only, up to 100 MB each. Students can read the free preview pages
          before buying.
        </p>
        <Table
          rows={files}
          rowKey={(r) => r.key}
          empty="No PDFs uploaded yet. Upload at least one to publish."
          columns={[
            {
              label: "Title",
              render: (r) => (
                <Input
                  value={r.title}
                  maxLength={255}
                  aria-label="File title"
                  onChange={(e) => setFile(r.key, { title: e.target.value })}
                />
              ),
            },
            {
              label: "Pages",
              render: (r) =>
                r.pageCount ?? (
                  <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    disabled={pdfAct.busy}
                    onClick={() => recount(r)}
                  >
                    Check PDF
                  </Button>
                ),
            },
            {
              label: "Free preview",
              render: (r) => (
                <div className="flex items-center gap-2">
                  <Switch
                    aria-label="Free preview"
                    checked={r.previewEnabled}
                    onCheckedChange={(v) =>
                      setFile(r.key, {
                        previewEnabled: v,
                        previewPages: v
                          ? (r.previewPages ?? Math.min(3, r.pageCount || 3))
                          : r.previewPages,
                      })
                    }
                  />
                  {r.previewEnabled && (
                    <Input
                      type="number"
                      min={1}
                      max={r.pageCount ?? undefined}
                      className="w-20"
                      aria-label="Preview pages"
                      value={r.previewPages ?? ""}
                      onChange={(e) =>
                        setFile(r.key, {
                          previewPages: numOrNull(e.target.value),
                        })
                      }
                    />
                  )}
                </div>
              ),
            },
            {
              label: "Order",
              render: (r) => {
                const i = files.indexOf(r)
                return (
                  <div className="flex gap-1">
                    <Button
                      type="button"
                      size="xs"
                      variant="outline"
                      disabled={i === 0}
                      onClick={() => move(i, -1)}
                    >
                      Up
                    </Button>
                    <Button
                      type="button"
                      size="xs"
                      variant="outline"
                      disabled={i === files.length - 1}
                      onClick={() => move(i, 1)}
                    >
                      Down
                    </Button>
                  </div>
                )
              },
            },
            {
              label: "",
              render: (r) => (
                <div className="flex gap-1">
                  <a
                    href={r.fileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm underline underline-offset-4"
                  >
                    Open
                  </a>
                  <Button
                    type="button"
                    size="xs"
                    variant="destructive"
                    onClick={() =>
                      setFiles((rows) => rows.filter((x) => x.key !== r.key))
                    }
                  >
                    Remove
                  </Button>
                </div>
              ),
            },
          ]}
        />
        <Field label="Add a PDF">
          <FileInput
            folder="products/files"
            accept="application/pdf"
            onUploaded={addFile}
          />
        </Field>
        {pdfAct.busy && <Loading />}
        <ErrorText>{pdfAct.error}</ErrorText>
        <div className="flex items-center gap-2">
          <Switch
            id="allow-download"
            checked={f.allowDownload}
            onCheckedChange={(v) => set("allowDownload", v)}
          />
          <Label htmlFor="allow-download">Buyers can download the PDFs</Label>
        </div>
      </Section>

      <Section title="Details">
        <Field label="Title">
          <Input
            required
            minLength={3}
            maxLength={255}
            value={f.title}
            onChange={(e) => set("title", e.target.value)}
          />
        </Field>
        <Field label="Short description" hint="Shown on the product card.">
          <Input
            maxLength={255}
            value={f.shortDescription}
            onChange={(e) => set("shortDescription", e.target.value)}
          />
        </Field>
        <Field label="Full description" hint="At least 10 characters.">
          <Textarea
            required
            minLength={10}
            rows={6}
            value={f.description}
            onChange={(e) => set("description", e.target.value)}
          />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Category">
            <Select
              value={f.category}
              options={[
                { value: "", label: "No category" },
                ...CATEGORIES.map((c) => ({ value: c, label: c })),
              ]}
              onChange={(e) => set("category", e.target.value)}
            />
          </Field>
          <Field label="Languages" hint="Comma separated.">
            <Input
              value={f.languages}
              onChange={(e) => set("languages", e.target.value)}
            />
          </Field>
          <Field label="Exams" hint="Comma separated, up to 5.">
            <Input
              value={f.examNames}
              onChange={(e) => set("examNames", e.target.value)}
            />
          </Field>
          <Field label="Tags" hint="Comma separated.">
            <Input
              value={f.tags}
              onChange={(e) => set("tags", e.target.value)}
            />
          </Field>
        </div>
        {pdfText.trim().length >= 20 && (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className="self-start"
            disabled={pdfAct.busy}
            onClick={suggest}
          >
            Suggest category, exam and tags from the PDF
          </Button>
        )}
      </Section>

      <Section title="Price">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Price (Rs)" hint="0 makes it free.">
            <Input
              type="number"
              min={0}
              value={f.price}
              onChange={(e) => set("price", e.target.value)}
            />
          </Field>
          <Field label="Discounted price (Rs)" hint="Optional.">
            <Input
              type="number"
              min={0}
              disabled={!(Number(f.price) > 0)}
              value={f.discountPrice}
              onChange={(e) => set("discountPrice", e.target.value)}
            />
          </Field>
        </div>
      </Section>

      <Section title="Thumbnail">
        {f.thumbnailUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={f.thumbnailUrl}
            alt="Thumbnail"
            className="h-24 w-auto self-start rounded-md border"
          />
        )}
        <FileInput
          folder="products/thumbnails"
          accept="image/*"
          onUploaded={(u) =>
            setF((p) => ({
              ...p,
              thumbnailUrl: u.publicUrl,
              thumbnailFileId: u.key,
            }))
          }
        />
        {f.thumbnailUrl && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="self-start"
            onClick={() =>
              setF((p) => ({ ...p, thumbnailUrl: "", thumbnailFileId: "" }))
            }
          >
            Remove thumbnail
          </Button>
        )}
      </Section>

      <ErrorText>{act.error}</ErrorText>
      <Button type="submit" disabled={act.busy || pdfAct.busy}>
        {act.busy ? "Saving..." : "Save changes"}
      </Button>
    </form>
  )
}
