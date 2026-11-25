"use client"

import { ArrowDown, ArrowUp } from "lucide-react"
import { useParams } from "next/navigation"
import { useState } from "react"
import {
  Button,
  Checkbox,
  ConfirmButton,
  Empty,
  ErrorText,
  Field,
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
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { toast } from "@/components/ui/toast"
import { qs, teacherApi } from "@/lib/client"
import { BulkUpload } from "../../../_components/bulk-upload"
import { ItemForm } from "../../../_components/item-form"
import { QuestionForm } from "../../../_components/question-form"
import {
  correctAnswerText,
  downloadTestPdf,
  stripHtml,
  typeLabel,
  type BankQuestion,
  type Subject,
  type SubjectSection,
  type TestItem,
  type TestQuestion,
} from "../../../_lib/api"

function MoveButtons({
  index,
  count,
  disabled,
  onMove,
}: {
  index: number
  count: number
  disabled?: boolean
  onMove: (index: number, dir: -1 | 1) => void
}) {
  return (
    <div className="flex gap-1">
      <Button
        size="icon-xs"
        variant="outline"
        aria-label="Move up"
        disabled={disabled || index === 0}
        onClick={() => onMove(index, -1)}
      >
        <ArrowUp />
      </Button>
      <Button
        size="icon-xs"
        variant="outline"
        aria-label="Move down"
        disabled={disabled || index === count - 1}
        onClick={() => onMove(index, 1)}
      >
        <ArrowDown />
      </Button>
    </div>
  )
}

function swap<T>(list: T[], index: number, dir: -1 | 1) {
  const next = [...list]
  const target = index + dir
  if (target < 0 || target >= next.length) return null
  ;[next[index], next[target]] = [next[target], next[index]]
  return next
}

function SubjectForm({
  testItemId,
  subject,
  onSaved,
}: {
  testItemId: number
  subject?: Subject
  onSaved: () => void
}) {
  const [f, setF] = useState({
    subjectName: subject?.subjectName ?? "",
    durationMinutes: subject?.durationMinutes?.toString() ?? "",
    maxAttemptsAllowed: subject?.maxAttemptsAllowed?.toString() ?? "",
    description: subject?.description ?? "",
  })
  const { busy, error, run } = useAction()
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={async (e) => {
        e.preventDefault()
        const body = {
          subjectName: f.subjectName.trim(),
          durationMinutes: f.durationMinutes ? Number(f.durationMinutes) : null,
          maxAttemptsAllowed: f.maxAttemptsAllowed
            ? Number(f.maxAttemptsAllowed)
            : null,
          description: f.description.trim() || null,
        }
        const ok = await run(() =>
          subject
            ? teacherApi("teacher/test-item-subjects/update", {
                id: subject.id,
                ...body,
              })
            : teacherApi("teacher/test-item-subjects/create", {
                testItemId,
                ...body,
              })
        )
        if (ok) onSaved()
      }}
    >
      <Field label="Subject name">
        <Input
          required
          value={f.subjectName}
          onChange={(e) => setF({ ...f, subjectName: e.target.value })}
        />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Duration (minutes)" hint="Used with subject-wise timing">
          <Input
            type="number"
            min={1}
            value={f.durationMinutes}
            onChange={(e) => setF({ ...f, durationMinutes: e.target.value })}
          />
        </Field>
        <Field label="Max questions to attempt" hint="Optional">
          <Input
            type="number"
            min={1}
            value={f.maxAttemptsAllowed}
            onChange={(e) => setF({ ...f, maxAttemptsAllowed: e.target.value })}
          />
        </Field>
      </div>
      <Field label="Description" hint="Optional">
        <Textarea
          rows={2}
          value={f.description}
          onChange={(e) => setF({ ...f, description: e.target.value })}
        />
      </Field>
      <ErrorText>{error}</ErrorText>
      <div>
        <Button type="submit" disabled={busy}>
          {subject ? "Save subject" : "Add subject"}
        </Button>
      </div>
    </form>
  )
}

function SectionsCard({
  subjectId,
  sections,
  onChanged,
}: {
  subjectId: number
  sections: SubjectSection[]
  onChanged: () => void
}) {
  const act = useAction()
  const [name, setName] = useState("")
  const [max, setMax] = useState("")
  const [editing, setEditing] = useState<SubjectSection | null>(null)
  const [editName, setEditName] = useState("")
  const [editMax, setEditMax] = useState("")

  const move = async (index: number, dir: -1 | 1) => {
    const next = swap(sections, index, dir)
    if (!next) return
    const ok = await act.run(() =>
      teacherApi("teacher/subject-sections/reorder", {
        items: next.map((s, i) => ({ sectionId: s.id, orderIndex: i })),
      })
    )
    if (ok) onChanged()
  }

  return (
    <Section title="Sections">
      <p className="text-sm text-muted-foreground">
        Optional groups inside this subject, e.g. Part A and Part B.
      </p>
      <Table
        rows={sections}
        rowKey={(s) => s.id}
        empty="No sections."
        columns={[
          {
            label: "Order",
            render: (s) => (
              <MoveButtons
                index={sections.indexOf(s)}
                count={sections.length}
                disabled={act.busy}
                onMove={move}
              />
            ),
          },
          { label: "Section", render: (s) => s.sectionName },
          {
            label: "Max attempts",
            render: (s) => s.maxAttemptsAllowed ?? "All",
          },
          {
            label: "Actions",
            render: (s) => (
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setEditing(s)
                    setEditName(s.sectionName)
                    setEditMax(s.maxAttemptsAllowed?.toString() ?? "")
                  }}
                >
                  Edit
                </Button>
                <ConfirmButton
                  message={`Delete section "${s.sectionName}"? Its questions stay in the subject.`}
                  onConfirm={async () => {
                    const ok = await act.run(() =>
                      teacherApi("teacher/subject-sections/delete", {
                        id: s.id,
                      })
                    )
                    if (ok) onChanged()
                  }}
                >
                  Delete
                </ConfirmButton>
              </div>
            ),
          },
        ]}
      />
      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={async (e) => {
          e.preventDefault()
          const ok = await act.run(() =>
            teacherApi("teacher/subject-sections/create", {
              subjectId,
              sectionName: name.trim(),
              maxAttemptsAllowed: max ? Number(max) : null,
            })
          )
          if (ok) {
            setName("")
            setMax("")
            onChanged()
          }
        }}
      >
        <Field label="New section">
          <Input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </Field>
        <Field label="Max attempts">
          <Input
            type="number"
            min={1}
            className="w-28"
            value={max}
            onChange={(e) => setMax(e.target.value)}
          />
        </Field>
        <Button type="submit" variant="outline" disabled={act.busy}>
          Add section
        </Button>
      </form>
      <ErrorText>{act.error}</ErrorText>

      <Dialog
        open={!!editing}
        onOpenChange={(o) => {
          if (!o) setEditing(null)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit section</DialogTitle>
          </DialogHeader>
          <form
            className="flex flex-col gap-4"
            onSubmit={async (e) => {
              e.preventDefault()
              if (!editing) return
              const ok = await act.run(() =>
                teacherApi("teacher/subject-sections/update", {
                  id: editing.id,
                  sectionName: editName.trim(),
                  maxAttemptsAllowed: editMax ? Number(editMax) : null,
                })
              )
              if (ok) {
                setEditing(null)
                onChanged()
              }
            }}
          >
            <Field label="Section name">
              <Input
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
              />
            </Field>
            <Field label="Max attempts" hint="Leave empty for all">
              <Input
                type="number"
                min={1}
                value={editMax}
                onChange={(e) => setEditMax(e.target.value)}
              />
            </Field>
            <ErrorText>{act.error}</ErrorText>
            <div>
              <Button type="submit" disabled={act.busy}>
                Save section
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </Section>
  )
}

function ImportFromBank({
  subjectId,
  onImported,
}: {
  subjectId: number
  onImported: () => void
}) {
  const [search, setSearch] = useState("")
  const [query, setQuery] = useState("")
  const [page, setPage] = useState(1)
  const [picked, setPicked] = useState<number[]>([])
  const bank = useLoad(
    () =>
      teacherApi<{ questions: BankQuestion[]; total: number; limit: number }>(
        "teacher/question-bank/list" +
          qs({ page, limit: 25, search: query, checkSubjectId: subjectId })
      ),
    [page, query, subjectId]
  )
  const act = useAction()
  const pages = bank.data ? Math.max(1, Math.ceil(bank.data.total / 25)) : 1

  return (
    <div className="flex flex-col gap-3">
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          setPage(1)
          setQuery(search)
        }}
      >
        <Input
          placeholder="Search the question bank"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Button type="submit" variant="outline">
          Search
        </Button>
      </form>
      <ErrorText>{bank.error || act.error}</ErrorText>
      {bank.loading && !bank.data ? (
        <Loading />
      ) : (
        <Table
          rows={bank.data?.questions ?? []}
          rowKey={(q) => q.id}
          empty="No questions in your bank match."
          columns={[
            {
              label: "Pick",
              render: (q) => (
                <Checkbox
                  label=""
                  disabled={q.alreadyImportedToSubject}
                  checked={picked.includes(q.id)}
                  onCheckedChange={(on) =>
                    setPicked((p) =>
                      on ? [...p, q.id] : p.filter((x) => x !== q.id)
                    )
                  }
                />
              ),
            },
            {
              label: "Question",
              render: (q) => (
                <div className="flex flex-col gap-1">
                  <span>{stripHtml(q.questionText)}</span>
                  {q.alreadyImportedToSubject && (
                    <Badge variant="secondary">Already in this subject</Badge>
                  )}
                </div>
              ),
            },
            { label: "Type", render: (q) => typeLabel(q.questionType) },
            { label: "Subject", render: (q) => q.subjectName ?? "-" },
          ]}
        />
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          variant="outline"
          disabled={page <= 1}
          onClick={() => setPage(page - 1)}
        >
          Previous
        </Button>
        <span className="text-sm">
          Page {page} of {pages}
        </span>
        <Button
          size="sm"
          variant="outline"
          disabled={page >= pages}
          onClick={() => setPage(page + 1)}
        >
          Next
        </Button>
        <Button
          className="ms-auto"
          disabled={act.busy || !picked.length}
          onClick={async () => {
            const res = await act.run(() =>
              teacherApi<{ importedCount: number }>(
                "teacher/question-bank/import-to-test",
                { questionBankIds: picked, subjectId }
              )
            )
            if (res) {
              toast.add({ title: `${res.importedCount} question(s) imported` })
              setPicked([])
              onImported()
            }
          }}
        >
          Import {picked.length || ""} selected
        </Button>
      </div>
    </div>
  )
}

function SubjectPanel({
  item,
  subject,
  onChanged,
}: {
  item: TestItem
  subject: Subject
  onChanged: () => void
}) {
  const sections = useLoad(
    () =>
      teacherApi<SubjectSection[]>(
        "teacher/subject-sections/list" + qs({ subjectId: subject.id })
      ),
    [subject.id]
  )
  const questions = useLoad(
    () =>
      teacherApi<TestQuestion[]>(
        "teacher/questions/by-subject" + qs({ subjectId: subject.id })
      ),
    [subject.id]
  )
  const act = useAction()
  const [dialog, setDialog] = useState<
    "add" | "bulk" | "bank" | "marks" | "timing" | null
  >(null)
  const [editing, setEditing] = useState<TestQuestion | null>(null)
  const [selected, setSelected] = useState<number[]>([])
  const [moveTo, setMoveTo] = useState("")
  const [marks, setMarks] = useState({ positive: "4", negative: "1" })
  const [seconds, setSeconds] = useState("60")
  const [bulkSection, setBulkSection] = useState("")

  const sectionList = [...(sections.data ?? [])].sort(
    (a, b) => a.orderIndex - b.orderIndex
  )
  const list = questions.data ?? []
  const sectionName = (id: number | null) =>
    sectionList.find((s) => s.id === id)?.sectionName ?? "-"

  const refresh = () => {
    questions.reload()
    onChanged()
  }
  const close = () => setDialog(null)

  const move = async (index: number, dir: -1 | 1) => {
    const next = swap(list, index, dir)
    if (!next) return
    const ok = await act.run(() =>
      teacherApi("teacher/questions/reorder", {
        items: next.map((q, i) => ({ questionId: q.id, orderIndex: i })),
      })
    )
    if (ok) questions.reload()
  }

  return (
    <div className="flex flex-col gap-4">
      <Section title={`Questions in ${subject.subjectName}`}>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setDialog("add")}>Add question</Button>
          <Button variant="outline" onClick={() => setDialog("bulk")}>
            Bulk upload
          </Button>
          <Button variant="outline" onClick={() => setDialog("bank")}>
            Import from bank
          </Button>
          <Button variant="outline" onClick={() => setDialog("marks")}>
            Set marks for all
          </Button>
          {item.questionWiseTiming && (
            <Button variant="outline" onClick={() => setDialog("timing")}>
              Set time for all
            </Button>
          )}
          <Button
            variant="outline"
            disabled={act.busy}
            onClick={() =>
              act.run(() =>
                downloadTestPdf(
                  item.id,
                  subject.id,
                  `${item.title}-${subject.subjectName}`
                )
              )
            }
          >
            Subject PDF
          </Button>
        </div>

        {selected.length > 0 && (
          <div className="flex flex-wrap items-end gap-2 rounded-md border p-3">
            <span className="text-sm">{selected.length} selected</span>
            <Button
              size="sm"
              variant="outline"
              disabled={act.busy}
              onClick={async () => {
                const res = await act.run(() =>
                  teacherApi<{ savedCount: number }>(
                    "teacher/question-bank/save-from-test",
                    { questionIds: selected }
                  )
                )
                if (res)
                  toast.add({
                    title: `${res.savedCount} question(s) saved to your bank`,
                  })
              }}
            >
              Save to question bank
            </Button>
            {sectionList.length > 0 && (
              <>
                <Select
                  className="w-48"
                  aria-label="Move to section"
                  value={moveTo}
                  onChange={(e) => setMoveTo(e.target.value)}
                  options={[
                    { value: "", label: "No section" },
                    ...sectionList.map((s) => ({
                      value: s.id,
                      label: s.sectionName,
                    })),
                  ]}
                />
                <Button
                  size="sm"
                  variant="outline"
                  disabled={act.busy}
                  onClick={async () => {
                    const ok = await act.run(() =>
                      teacherApi("teacher/questions/assign-sections", {
                        subjectId: subject.id,
                        assignments: [
                          {
                            sectionId: moveTo ? Number(moveTo) : null,
                            questionIds: selected,
                          },
                        ],
                      })
                    )
                    if (ok) {
                      setSelected([])
                      questions.reload()
                    }
                  }}
                >
                  Move to section
                </Button>
              </>
            )}
            <Button size="sm" variant="ghost" onClick={() => setSelected([])}>
              Clear
            </Button>
          </div>
        )}

        <ErrorText>{questions.error || act.error}</ErrorText>
        {questions.loading && !questions.data ? (
          <Loading />
        ) : (
          <Table
            rows={list}
            rowKey={(q) => q.id}
            empty="No questions yet."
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
                label: "#",
                render: (q) => (
                  <div className="flex items-center gap-2">
                    <span>{list.indexOf(q) + 1}</span>
                    <MoveButtons
                      index={list.indexOf(q)}
                      count={list.length}
                      disabled={act.busy}
                      onMove={move}
                    />
                  </div>
                ),
              },
              {
                label: "Question",
                render: (q) => (
                  <div className="flex max-w-md flex-col gap-1">
                    <span>{stripHtml(q.questionText) || "(image only)"}</span>
                    <span className="text-xs text-muted-foreground">
                      {typeLabel(q.questionType)}
                    </span>
                  </div>
                ),
              },
              { label: "Answer", render: (q) => correctAnswerText(q) },
              {
                label: "Marks",
                render: (q) =>
                  `+${Number(q.positiveMarks ?? 0)} / -${Number(q.negativeMarks ?? 0)}`,
              },
              { label: "Section", render: (q) => sectionName(q.sectionId) },
              {
                label: "Time",
                render: (q) =>
                  q.durationSeconds ? `${q.durationSeconds}s` : "-",
              },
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
                      message="Delete this question?"
                      onConfirm={async () => {
                        const ok = await act.run(() =>
                          teacherApi("teacher/questions/delete", {
                            questionId: q.id,
                          })
                        )
                        if (ok) refresh()
                      }}
                    >
                      Delete
                    </ConfirmButton>
                  </div>
                ),
              },
            ]}
          />
        )}
      </Section>

      <SectionsCard
        subjectId={subject.id}
        sections={sectionList}
        onChanged={() => {
          sections.reload()
          questions.reload()
        }}
      />

      <Dialog
        open={dialog === "add" || !!editing}
        onOpenChange={(o) => {
          if (!o) {
            close()
            setEditing(null)
          }
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit question" : "Add question"}
            </DialogTitle>
          </DialogHeader>
          <QuestionForm
            key={editing?.id ?? "new"}
            mode="test"
            initial={editing ?? undefined}
            sections={sectionList}
            onSubmit={async (payload) => {
              if (editing) {
                await teacherApi("teacher/questions/update", {
                  questionId: editing.id,
                  subjectId: subject.id,
                  ...payload,
                })
                setEditing(null)
              } else {
                await teacherApi("teacher/questions/create", {
                  subjectId: subject.id,
                  ...payload,
                })
                close()
              }
              refresh()
            }}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={dialog === "bulk"} onOpenChange={(o) => !o && close()}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Bulk upload questions</DialogTitle>
          </DialogHeader>
          <BulkUpload
            extra={
              sectionList.length > 0 && (
                <Field label="Add to section">
                  <Select
                    value={bulkSection}
                    onChange={(e) => setBulkSection(e.target.value)}
                    options={[
                      { value: "", label: "No section" },
                      ...sectionList.map((s) => ({
                        value: s.id,
                        label: s.sectionName,
                      })),
                    ]}
                  />
                </Field>
              )
            }
            onUpload={async (questionsToAdd) => {
              const res = await teacherApi<{ count: number }>(
                "teacher/questions/bulk-upload",
                {
                  subjectId: subject.id,
                  sectionId: bulkSection ? Number(bulkSection) : null,
                  questions: questionsToAdd,
                }
              )
              toast.add({ title: `${res.count} question(s) uploaded` })
              close()
              refresh()
            }}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={dialog === "bank"} onOpenChange={(o) => !o && close()}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>Import from question bank</DialogTitle>
          </DialogHeader>
          <ImportFromBank
            subjectId={subject.id}
            onImported={() => {
              close()
              refresh()
            }}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={dialog === "marks"} onOpenChange={(o) => !o && close()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Set marks for every question</DialogTitle>
            <DialogDescription>
              Applies to all questions in {subject.subjectName}.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Marks for correct answer">
              <Input
                type="number"
                min={0}
                step="any"
                value={marks.positive}
                onChange={(e) =>
                  setMarks({ ...marks, positive: e.target.value })
                }
              />
            </Field>
            <Field label="Negative marks">
              <Input
                type="number"
                min={0}
                step="any"
                value={marks.negative}
                onChange={(e) =>
                  setMarks({ ...marks, negative: e.target.value })
                }
              />
            </Field>
          </div>
          <ErrorText>{act.error}</ErrorText>
          <div>
            <Button
              disabled={act.busy}
              onClick={async () => {
                const res = await act.run(() =>
                  teacherApi<{ updatedCount: number }>(
                    "teacher/questions/bulk-update-marks",
                    {
                      subjectId: subject.id,
                      positiveMarks: Number(marks.positive),
                      negativeMarks: Math.abs(Number(marks.negative)),
                    }
                  )
                )
                if (res) {
                  toast.add({
                    title: `${res.updatedCount} question(s) updated`,
                  })
                  close()
                  questions.reload()
                }
              }}
            >
              Apply
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={dialog === "timing"} onOpenChange={(o) => !o && close()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Set time for every question</DialogTitle>
            <DialogDescription>
              Applies to all questions in {subject.subjectName}.
            </DialogDescription>
          </DialogHeader>
          <Field label="Seconds per question">
            <Input
              type="number"
              min={1}
              value={seconds}
              onChange={(e) => setSeconds(e.target.value)}
            />
          </Field>
          <ErrorText>{act.error}</ErrorText>
          <div>
            <Button
              disabled={act.busy}
              onClick={async () => {
                const res = await act.run(() =>
                  teacherApi<{ updatedCount: number }>(
                    "teacher/questions/bulk-update-timing",
                    {
                      subjectId: subject.id,
                      durationSeconds: Number(seconds),
                    }
                  )
                )
                if (res) {
                  toast.add({
                    title: `${res.updatedCount} question(s) updated`,
                  })
                  close()
                  refresh()
                }
              }}
            >
              Apply
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default function TestItemPage() {
  const params = useParams<{ id: string; itemId: string }>()
  const testId = Number(params.id)
  const itemId = Number(params.itemId)

  const items = useLoad(
    () =>
      teacherApi<TestItem[]>(
        "teacher/test-items/list" + qs({ packageId: testId })
      ),
    [testId]
  )
  const subjects = useLoad(
    () =>
      teacherApi<Subject[]>(
        "teacher/test-item-subjects/list" + qs({ testItemId: itemId })
      ),
    [itemId]
  )
  const allQuestions = useLoad(
    () =>
      teacherApi<TestQuestion[]>(
        "teacher/questions/list" + qs({ testItemId: itemId })
      ),
    [itemId]
  )
  const act = useAction()
  const [editItem, setEditItem] = useState(false)
  const [subjectDialog, setSubjectDialog] = useState<"add" | "bulk" | null>(
    null
  )
  const [editSubject, setEditSubject] = useState<Subject | null>(null)
  const [bulkNames, setBulkNames] = useState("")
  const [tab, setTab] = useState<string | null>(null)

  const item = items.data?.find((i) => i.id === itemId)
  const subjectList = [...(subjects.data ?? [])].sort(
    (a, b) => a.orderIndex - b.orderIndex
  )
  const activeTab =
    tab && subjectList.some((s) => String(s.id) === tab)
      ? tab
      : subjectList[0]
        ? String(subjectList[0].id)
        : null

  const refresh = () => {
    subjects.reload()
    items.reload()
    allQuestions.reload()
  }

  const moveSubject = async (index: number, dir: -1 | 1) => {
    const next = swap(subjectList, index, dir)
    if (!next) return
    const ok = await act.run(() =>
      teacherApi("teacher/test-item-subjects/reorder", {
        items: next.map((s, i) => ({ subjectId: s.id, orderIndex: i })),
      })
    )
    if (ok) subjects.reload()
  }

  if (items.loading && !items.data) return <Loading />
  if (items.error) return <ErrorText>{items.error}</ErrorText>
  if (!item) return <Empty>This test was not found.</Empty>

  return (
    <div>
      <PageTitle
        actions={
          <>
            <LinkButton href={`/dashboard/tests/${testId}`}>
              Back to series
            </LinkButton>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setEditItem(true)}
            >
              Test settings
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={act.busy}
              onClick={() =>
                act.run(() => downloadTestPdf(item.id, undefined, item.title))
              }
            >
              Download PDF
            </Button>
          </>
        }
      >
        {item.title}
      </PageTitle>

      <div className="mb-4 flex flex-wrap gap-2">
        <Badge variant="outline">
          {item.subjectWiseTiming
            ? "Subject-wise timing"
            : item.questionWiseTiming
              ? "Question-wise timing"
              : `${item.durationMinutes} min overall`}
        </Badge>
        <Badge variant="outline">
          {allQuestions.data?.length ?? item.questionsCount} questions
        </Badge>
        {item.isFree && <Badge variant="secondary">Free</Badge>}
        {item.missingAnswerCount > 0 && (
          <Badge variant="destructive">
            {item.missingAnswerCount} missing answers
          </Badge>
        )}
      </div>

      <Section title="Subjects">
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={() => setSubjectDialog("add")}>
            Add subject
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setSubjectDialog("bulk")}
          >
            Add several subjects
          </Button>
        </div>
        <ErrorText>{subjects.error || act.error}</ErrorText>
        <Table
          rows={subjectList}
          rowKey={(s) => s.id}
          empty="Add a subject before adding questions."
          columns={[
            {
              label: "Order",
              render: (s) => (
                <MoveButtons
                  index={subjectList.indexOf(s)}
                  count={subjectList.length}
                  disabled={act.busy}
                  onMove={moveSubject}
                />
              ),
            },
            { label: "Subject", render: (s) => s.subjectName },
            { label: "Questions", render: (s) => s.actualQuestionCount },
            {
              label: "Duration",
              render: (s) =>
                s.durationMinutes ? `${s.durationMinutes} min` : "-",
            },
            {
              label: "Max attempts",
              render: (s) => s.maxAttemptsAllowed ?? "All",
            },
            {
              label: "Actions",
              render: (s) => (
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setEditSubject(s)}
                  >
                    Edit
                  </Button>
                  <ConfirmButton
                    message={`Delete "${s.subjectName}" and its questions?`}
                    onConfirm={async () => {
                      const ok = await act.run(() =>
                        teacherApi("teacher/test-item-subjects/delete", {
                          id: s.id,
                        })
                      )
                      if (ok) refresh()
                    }}
                  >
                    Delete
                  </ConfirmButton>
                </div>
              ),
            },
          ]}
        />
      </Section>

      {activeTab && (
        <Tabs value={activeTab} onValueChange={(v) => setTab(String(v))}>
          <TabsList className="flex-wrap">
            {subjectList.map((s) => (
              <TabsTrigger key={s.id} value={String(s.id)}>
                {s.subjectName}
              </TabsTrigger>
            ))}
          </TabsList>
          {subjectList.map((s) => (
            <TabsContent key={s.id} value={String(s.id)} className="pt-4">
              <SubjectPanel item={item} subject={s} onChanged={refresh} />
            </TabsContent>
          ))}
        </Tabs>
      )}

      <Dialog open={editItem} onOpenChange={setEditItem}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Test settings</DialogTitle>
          </DialogHeader>
          <ItemForm
            packageId={testId}
            item={item}
            onSaved={() => {
              setEditItem(false)
              items.reload()
            }}
          />
        </DialogContent>
      </Dialog>

      <Dialog
        open={subjectDialog === "add" || !!editSubject}
        onOpenChange={(o) => {
          if (!o) {
            setSubjectDialog(null)
            setEditSubject(null)
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editSubject ? "Edit subject" : "Add subject"}
            </DialogTitle>
          </DialogHeader>
          <SubjectForm
            key={editSubject?.id ?? "new"}
            testItemId={itemId}
            subject={editSubject ?? undefined}
            onSaved={() => {
              setSubjectDialog(null)
              setEditSubject(null)
              refresh()
            }}
          />
        </DialogContent>
      </Dialog>

      <Dialog
        open={subjectDialog === "bulk"}
        onOpenChange={(o) => !o && setSubjectDialog(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add several subjects</DialogTitle>
            <DialogDescription>
              One subject name per line. Names the test already has are skipped.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            rows={6}
            value={bulkNames}
            onChange={(e) => setBulkNames(e.target.value)}
          />
          <ErrorText>{act.error}</ErrorText>
          <div>
            <Button
              disabled={act.busy}
              onClick={async () => {
                const subjectNames = bulkNames
                  .split("\n")
                  .map((n) => n.trim())
                  .filter(Boolean)
                const res = await act.run(() =>
                  teacherApi<{ created: unknown[]; skipped: string[] }>(
                    "teacher/test-item-subjects/bulk-create",
                    { testItemId: itemId, subjectNames }
                  )
                )
                if (res) {
                  toast.add({
                    title: `${res.created.length} subject(s) added`,
                    description: res.skipped.length
                      ? `Skipped: ${res.skipped.join(", ")}`
                      : undefined,
                  })
                  setBulkNames("")
                  setSubjectDialog(null)
                  refresh()
                }
              }}
            >
              Add subjects
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
