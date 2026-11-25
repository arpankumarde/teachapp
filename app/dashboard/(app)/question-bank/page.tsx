"use client"

import { useState } from "react"
import {
  Button,
  Checkbox,
  ConfirmButton,
  ErrorText,
  Field,
  Input,
  Loading,
  PageTitle,
  Select,
  Table,
  date,
  useAction,
  useLoad,
} from "@/components/dash"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { toast } from "@/components/ui/toast"
import { qs, teacherApi } from "@/lib/client"
import { BulkUpload } from "../tests/_components/bulk-upload"
import { QuestionForm } from "../tests/_components/question-form"
import {
  QUESTION_TYPES,
  correctAnswerText,
  loadExams,
  stripHtml,
  typeLabel,
  type BankQuestion,
} from "../tests/_lib/api"

const LIMIT = 25

type BankList = {
  questions: BankQuestion[]
  availableSubjects: string[]
  total: number
  page: number
}

export default function QuestionBankPage() {
  const [filters, setFilters] = useState({
    search: "",
    subjectName: "",
    questionType: "",
  })
  const [draft, setDraft] = useState("")
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<number[]>([])
  const [dialog, setDialog] = useState<"add" | "bulk" | null>(null)
  const [editing, setEditing] = useState<BankQuestion | null>(null)
  const [bulkMeta, setBulkMeta] = useState({
    subjectName: "",
    tags: "",
    examId: "",
  })

  const bank = useLoad(
    () =>
      teacherApi<BankList>(
        "teacher/question-bank/list" + qs({ page, limit: LIMIT, ...filters })
      ),
    [page, filters]
  )
  const exams = useLoad(loadExams, [])
  const act = useAction()
  const pages = bank.data ? Math.max(1, Math.ceil(bank.data.total / LIMIT)) : 1
  const rows = bank.data?.questions ?? []

  const setFilter = (k: keyof typeof filters, v: string) => {
    setPage(1)
    setSelected([])
    setFilters((f) => ({ ...f, [k]: v }))
  }

  const remove = async (ids: number[]) => {
    const res = await act.run(() =>
      teacherApi<{ deletedCount: number }>("teacher/question-bank/delete", {
        questionIds: ids,
      })
    )
    if (res) {
      toast.add({ title: `${res.deletedCount} question(s) deleted` })
      setSelected((s) => s.filter((id) => !ids.includes(id)))
      bank.reload()
    }
  }

  const closeForm = () => {
    setDialog(null)
    setEditing(null)
  }

  return (
    <div>
      <PageTitle
        actions={
          <>
            <Button onClick={() => setDialog("add")}>Add question</Button>
            <Button variant="outline" onClick={() => setDialog("bulk")}>
              Bulk upload
            </Button>
          </>
        }
      >
        Question bank
      </PageTitle>
      <p className="mb-4 text-sm text-muted-foreground">
        Reusable questions. Save questions here from any test, or import them
        into a test subject from the test editor.
      </p>

      <div className="mb-4 flex flex-wrap items-end gap-3">
        <form
          className="flex items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            setFilter("search", draft.trim())
          }}
        >
          <Field label="Search">
            <Input value={draft} onChange={(e) => setDraft(e.target.value)} />
          </Field>
          <Button type="submit" variant="outline">
            Search
          </Button>
        </form>
        <Field label="Subject">
          <Select
            value={filters.subjectName}
            onChange={(e) => setFilter("subjectName", e.target.value)}
            options={[
              { value: "", label: "All subjects" },
              ...(bank.data?.availableSubjects ?? []).map((s) => ({
                value: s,
                label: s,
              })),
            ]}
          />
        </Field>
        <Field label="Type">
          <Select
            value={filters.questionType}
            onChange={(e) => setFilter("questionType", e.target.value)}
            options={[{ value: "", label: "All types" }, ...QUESTION_TYPES]}
          />
        </Field>
      </div>

      {selected.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-2 rounded-md border p-3">
          <span className="text-sm">{selected.length} selected</span>
          <ConfirmButton
            message={`Delete ${selected.length} question(s) from your bank?`}
            disabled={act.busy}
            onConfirm={() => remove(selected)}
          >
            Delete selected
          </ConfirmButton>
          <Button size="sm" variant="ghost" onClick={() => setSelected([])}>
            Clear
          </Button>
        </div>
      )}

      <ErrorText>{bank.error || act.error}</ErrorText>
      {bank.loading && !bank.data ? (
        <Loading />
      ) : (
        <Table
          rows={rows}
          rowKey={(q) => q.id}
          empty="No questions in your bank yet."
          columns={[
            {
              label: "Pick",
              render: (q) => (
                <Checkbox
                  label=""
                  checked={selected.includes(q.id)}
                  onCheckedChange={(on) =>
                    setSelected((p) =>
                      on ? [...p, q.id] : p.filter((x) => x !== q.id)
                    )
                  }
                />
              ),
            },
            {
              label: "Question",
              render: (q) => (
                <div className="flex max-w-md flex-col gap-1">
                  <span>{stripHtml(q.questionText) || "(image only)"}</span>
                  <div className="flex flex-wrap gap-1">
                    {(q.tags ?? []).map((t) => (
                      <Badge key={t} variant="outline">
                        {t}
                      </Badge>
                    ))}
                  </div>
                </div>
              ),
            },
            { label: "Type", render: (q) => typeLabel(q.questionType) },
            { label: "Answer", render: (q) => correctAnswerText(q) },
            {
              label: "Marks",
              render: (q) =>
                `+${Number(q.positiveMarks ?? 0)} / -${Number(q.negativeMarks ?? 0)}`,
            },
            { label: "Subject", render: (q) => q.subjectName ?? "-" },
            {
              label: "Source",
              render: (q) =>
                q.sourceTestSeriesTitle
                  ? `${q.sourceTestSeriesTitle}${q.sourceTestItemTitle ? ` / ${q.sourceTestItemTitle}` : ""}`
                  : "Added directly",
            },
            { label: "Added", render: (q) => date(q.createdAt) },
            {
              label: "Actions",
              render: (q) => (
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setEditing(q)}
                  >
                    Edit
                  </Button>
                  <ConfirmButton
                    message="Delete this question from your bank?"
                    disabled={act.busy}
                    onConfirm={() => remove([q.id])}
                  >
                    Delete
                  </ConfirmButton>
                </div>
              ),
            },
          ]}
        />
      )}

      <div className="mt-4 flex items-center gap-2">
        <Button
          size="sm"
          variant="outline"
          disabled={page <= 1}
          onClick={() => setPage(page - 1)}
        >
          Previous
        </Button>
        <span className="text-sm">
          Page {page} of {pages} ({bank.data?.total ?? 0} questions)
        </span>
        <Button
          size="sm"
          variant="outline"
          disabled={page >= pages}
          onClick={() => setPage(page + 1)}
        >
          Next
        </Button>
      </div>

      <Dialog
        open={dialog === "add" || !!editing}
        onOpenChange={(o) => !o && closeForm()}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit question" : "Add question"}
            </DialogTitle>
          </DialogHeader>
          <QuestionForm
            key={editing?.id ?? "new"}
            mode="bank"
            initial={editing ?? undefined}
            exams={exams.data ?? []}
            onSubmit={async (payload) => {
              if (editing) {
                await teacherApi("teacher/question-bank/update", {
                  questionId: editing.id,
                  ...payload,
                })
              } else {
                await teacherApi("teacher/question-bank/create", payload)
              }
              closeForm()
              bank.reload()
            }}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={dialog === "bulk"} onOpenChange={(o) => !o && closeForm()}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Bulk upload to question bank</DialogTitle>
            <DialogDescription>
              The subject, tags and exam below apply to every uploaded question.
            </DialogDescription>
          </DialogHeader>
          <BulkUpload
            extra={
              <div className="grid gap-3 sm:grid-cols-3">
                <Field label="Subject">
                  <Input
                    value={bulkMeta.subjectName}
                    onChange={(e) =>
                      setBulkMeta({ ...bulkMeta, subjectName: e.target.value })
                    }
                  />
                </Field>
                <Field label="Tags" hint="Comma separated">
                  <Input
                    value={bulkMeta.tags}
                    onChange={(e) =>
                      setBulkMeta({ ...bulkMeta, tags: e.target.value })
                    }
                  />
                </Field>
                <Field label="Exam">
                  <Select
                    value={bulkMeta.examId}
                    onChange={(e) =>
                      setBulkMeta({ ...bulkMeta, examId: e.target.value })
                    }
                    options={[
                      { value: "", label: "None" },
                      ...(exams.data ?? []).map((x) => ({
                        value: x.id,
                        label: x.examName,
                      })),
                    ]}
                  />
                </Field>
              </div>
            }
            onUpload={async (questions) => {
              const res = await teacherApi<{ count: number }>(
                "teacher/question-bank/bulk-upload",
                {
                  subjectName: bulkMeta.subjectName.trim() || null,
                  examId: bulkMeta.examId ? Number(bulkMeta.examId) : null,
                  tags: bulkMeta.tags
                    .split(",")
                    .map((t) => t.trim())
                    .filter(Boolean),
                  questions,
                }
              )
              toast.add({
                title: `${res.count} question(s) added to your bank`,
              })
              closeForm()
              bank.reload()
            }}
          />
        </DialogContent>
      </Dialog>
    </div>
  )
}
