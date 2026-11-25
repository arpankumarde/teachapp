"use client"

import { ArrowDown, ArrowUp } from "lucide-react"
import { useParams } from "next/navigation"
import { useState } from "react"
import {
  Button,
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
  date,
  useAction,
  useLoad,
} from "@/components/dash"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { toast } from "@/components/ui/toast"
import { qs, teacherApi } from "@/lib/client"
import { ItemForm } from "../_components/item-form"
import { PublishControls, StatusBadge } from "../_components/publish-controls"
import { SeriesForm } from "../_components/series-form"
import { downloadTestPdf, type TeacherTest, type TestItem } from "../_lib/api"

const timingLabel = (i: TestItem) =>
  i.subjectWiseTiming
    ? "Subject-wise"
    : i.questionWiseTiming
      ? "Question-wise"
      : "Overall"

function ItemsTab({ testId }: { testId: number }) {
  const items = useLoad(
    () =>
      teacherApi<TestItem[]>(
        "teacher/test-items/list" + qs({ packageId: testId })
      ),
    [testId]
  )
  const act = useAction()
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<TestItem | null>(null)
  const [bulkCount, setBulkCount] = useState("5")
  const rows = [...(items.data ?? [])].sort(
    (a, b) => a.orderIndex - b.orderIndex
  )

  const move = async (index: number, dir: -1 | 1) => {
    const next = [...rows]
    const target = index + dir
    if (target < 0 || target >= next.length) return
    ;[next[index], next[target]] = [next[target], next[index]]
    const ok = await act.run(() =>
      teacherApi("teacher/test-items/reorder", {
        items: next.map((it, i) => ({ itemId: it.id, orderIndex: i })),
      })
    )
    if (ok) items.reload()
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-2">
        <Dialog open={adding} onOpenChange={setAdding}>
          <DialogTrigger render={<Button />}>Add test</DialogTrigger>
          <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
            <DialogHeader>
              <DialogTitle>Add a test</DialogTitle>
            </DialogHeader>
            <ItemForm
              packageId={testId}
              onSaved={() => {
                setAdding(false)
                items.reload()
              }}
            />
          </DialogContent>
        </Dialog>
        <div className="flex items-end gap-2">
          <Field label="Empty tests to add">
            <Input
              type="number"
              min={1}
              max={50}
              className="w-24"
              value={bulkCount}
              onChange={(e) => setBulkCount(e.target.value)}
            />
          </Field>
          <Button
            variant="outline"
            disabled={act.busy}
            onClick={async () => {
              const ok = await act.run(() =>
                teacherApi("teacher/test-items/bulk-create", {
                  packageId: testId,
                  count: Number(bulkCount),
                })
              )
              if (ok) items.reload()
            }}
          >
            Add empty tests
          </Button>
        </div>
      </div>

      <ErrorText>{items.error || act.error}</ErrorText>
      {items.loading && !items.data ? (
        <Loading />
      ) : (
        <Table
          rows={rows}
          rowKey={(i) => i.id}
          empty="No tests in this series yet."
          columns={[
            {
              label: "Order",
              render: (i) => {
                const idx = rows.indexOf(i)
                return (
                  <div className="flex gap-1">
                    <Button
                      size="icon-xs"
                      variant="outline"
                      aria-label="Move up"
                      disabled={idx === 0 || act.busy}
                      onClick={() => move(idx, -1)}
                    >
                      <ArrowUp />
                    </Button>
                    <Button
                      size="icon-xs"
                      variant="outline"
                      aria-label="Move down"
                      disabled={idx === rows.length - 1 || act.busy}
                      onClick={() => move(idx, 1)}
                    >
                      <ArrowDown />
                    </Button>
                  </div>
                )
              },
            },
            {
              label: "Test",
              render: (i) => (
                <div className="flex flex-col gap-1">
                  <span className="font-medium">{i.title}</span>
                  <div className="flex flex-wrap gap-1">
                    {i.isFree && <Badge variant="secondary">Free</Badge>}
                    {i.missingAnswerCount > 0 && (
                      <Badge variant="destructive">
                        {i.missingAnswerCount} missing answers
                      </Badge>
                    )}
                  </div>
                </div>
              ),
            },
            {
              label: "Duration",
              render: (i) =>
                i.subjectWiseTiming
                  ? `${i.totalSubjectDurationMinutes ?? 0} min (subjects)`
                  : i.questionWiseTiming
                    ? `${i.totalQuestionDurationMinutes ?? 0} min (questions)`
                    : `${i.durationMinutes} min`,
            },
            { label: "Timing", render: timingLabel },
            { label: "Subjects", render: (i) => i.subjectsCount },
            { label: "Questions", render: (i) => i.questionsCount },
            {
              label: "Scheduled",
              render: (i) => (i.scheduledDate ? date(i.scheduledDate) : "-"),
            },
            {
              label: "Actions",
              render: (i) => (
                <div className="flex flex-wrap gap-2">
                  <LinkButton href={`/dashboard/tests/${testId}/items/${i.id}`}>
                    Questions
                  </LinkButton>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setEditing(i)}
                  >
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={act.busy}
                    onClick={() =>
                      act.run(() => downloadTestPdf(i.id, undefined, i.title))
                    }
                  >
                    PDF
                  </Button>
                  <ConfirmButton
                    message={`Delete "${i.title}" and its questions?`}
                    disabled={act.busy}
                    onConfirm={async () => {
                      const ok = await act.run(() =>
                        teacherApi("teacher/test-items/delete", {
                          itemId: i.id,
                        })
                      )
                      if (ok) items.reload()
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

      <Dialog
        open={!!editing}
        onOpenChange={(o) => {
          if (!o) setEditing(null)
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Edit test</DialogTitle>
          </DialogHeader>
          {editing && (
            <ItemForm
              key={editing.id}
              packageId={testId}
              item={editing}
              onSaved={() => {
                setEditing(null)
                items.reload()
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

type VisibilityStatus = {
  visibility: "public" | "unlisted"
  publicationStatus: string
  live: boolean
  inReview: boolean
  publicPath: string | null
  publicRequestRejection: { reason: string | null } | null
}

type ExpiryStatus = {
  expiryDay: string | null
  expired: boolean
  status: string
  canRelist: boolean
}

function PublishingTab({
  test,
  onChanged,
}: {
  test: TeacherTest
  onChanged: () => void
}) {
  const ref = { contentType: "mock_test", contentId: test.id }
  const vis = useLoad(
    () =>
      teacherApi<VisibilityStatus>(
        "teacher/content-visibility/status" + qs(ref)
      ),
    [test.id, test.isPublished, test.inReview]
  )
  const expiry = useLoad(
    () => teacherApi<ExpiryStatus>("teacher/content-expiry/status" + qs(ref)),
    [test.id]
  )
  const rejection = useLoad(
    () =>
      teacherApi<{
        rejection: { reason: string | null; rejectedAt: string | null } | null
      }>("teacher/content-reviews/rejection" + qs(ref)),
    [test.id, test.inReview]
  )
  const [expiryDay, setExpiryDay] = useState<string | null>(null)
  const act = useAction()

  const setVisibility = async (visibility: string) => {
    const res = await act.run(() =>
      teacherApi<{ title: string; message: string }>(
        "teacher/content-visibility/update",
        { ...ref, visibility }
      )
    )
    if (res) {
      toast.add({ title: res.title, description: res.message })
      vis.reload()
      onChanged()
    }
  }

  const saveExpiry = async (day: string | null) => {
    const res = await act.run(() =>
      teacherApi<ExpiryStatus>("teacher/content-expiry/update", {
        ...ref,
        expiryDay: day,
      })
    )
    if (res) {
      expiry.setData(res)
      setExpiryDay(null)
      toast.add({ title: day ? "Expiry saved" : "Expiry removed" })
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <Section title="Status">
        <div className="flex items-center gap-2">
          <StatusBadge test={test} />
          {vis.data?.publicPath && vis.data.live && (
            <span className="text-sm text-muted-foreground">
              Public path: {vis.data.publicPath}
            </span>
          )}
        </div>
        {rejection.data?.rejection && (
          <ErrorText>
            Rejected by review
            {rejection.data.rejection.rejectedAt
              ? ` on ${date(rejection.data.rejection.rejectedAt)}`
              : ""}
            : {rejection.data.rejection.reason || "No reason given."}
          </ErrorText>
        )}
        {vis.data?.publicRequestRejection && (
          <ErrorText>
            Request to go public was rejected:{" "}
            {vis.data.publicRequestRejection.reason || "No reason given."}
          </ErrorText>
        )}
        <PublishControls test={test} onChanged={onChanged} />
      </Section>

      <Section title="Visibility">
        {vis.loading && !vis.data ? (
          <Loading />
        ) : (
          <Field
            label="Who can find this series"
            hint="Unlisted series open only from their link. Going public may need review."
          >
            <Select
              value={vis.data?.visibility ?? test.visibility}
              disabled={act.busy}
              onChange={(e) => setVisibility(e.target.value)}
              options={[
                { value: "public", label: "Public" },
                { value: "unlisted", label: "Unlisted" },
              ]}
            />
          </Field>
        )}
        <ErrorText>{vis.error}</ErrorText>
      </Section>

      <Section title="Sale expiry">
        {expiry.loading && !expiry.data ? (
          <Loading />
        ) : (
          <>
            <p className="text-sm">
              {expiry.data?.expiryDay
                ? `Last day on sale: ${expiry.data.expiryDay} (IST)`
                : "No expiry set."}{" "}
              {expiry.data && (
                <Badge variant="outline">{expiry.data.status}</Badge>
              )}
            </p>
            <div className="flex flex-wrap items-end gap-2">
              <Field label="Last day on sale">
                <Input
                  type="date"
                  value={expiryDay ?? expiry.data?.expiryDay ?? ""}
                  onChange={(e) => setExpiryDay(e.target.value)}
                />
              </Field>
              <Button
                disabled={act.busy || !expiryDay}
                onClick={() => saveExpiry(expiryDay)}
              >
                Save expiry
              </Button>
              {expiry.data?.expiryDay && (
                <Button
                  variant="outline"
                  disabled={act.busy}
                  onClick={() => saveExpiry(null)}
                >
                  Remove expiry
                </Button>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              After this day the series is unlisted automatically. Buyers keep
              access.
            </p>
          </>
        )}
        <ErrorText>{expiry.error}</ErrorText>
      </Section>
      <ErrorText>{act.error}</ErrorText>
    </div>
  )
}

export default function TestSeriesPage() {
  const { id } = useParams<{ id: string }>()
  const testId = Number(id)
  const tests = useLoad(() => teacherApi<TeacherTest[]>("teacher/tests/list"))
  const test = tests.data?.find((t) => t.id === testId)

  if (tests.loading && !tests.data) return <Loading />
  if (tests.error) return <ErrorText>{tests.error}</ErrorText>
  if (!test)
    return (
      <Empty>This test series was not found. It may be in the Trash.</Empty>
    )

  return (
    <div>
      <PageTitle
        actions={<LinkButton href="/dashboard/tests">All series</LinkButton>}
      >
        {test.title}
      </PageTitle>
      <Tabs defaultValue="items">
        <TabsList>
          <TabsTrigger value="items">Tests</TabsTrigger>
          <TabsTrigger value="details">Details</TabsTrigger>
          <TabsTrigger value="publishing">Publishing</TabsTrigger>
        </TabsList>
        <TabsContent value="items" className="pt-4">
          <ItemsTab testId={testId} />
        </TabsContent>
        <TabsContent value="details" className="pt-4">
          <Section title="Series details">
            <SeriesForm
              key={test.id}
              test={test}
              onSaved={() => {
                toast.add({ title: "Series details saved" })
                tests.reload()
              }}
            />
          </Section>
        </TabsContent>
        <TabsContent value="publishing" className="pt-4">
          <PublishingTab test={test} onChanged={tests.reload} />
        </TabsContent>
      </Tabs>
    </div>
  )
}
