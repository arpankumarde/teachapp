"use client"

import { teacherApi } from "@/lib/client"
import {
  Button,
  ConfirmButton,
  ErrorText,
  Loading,
  PageTitle,
  Section,
  Table,
  date,
  money,
  useAction,
  useLoad,
} from "@/components/dash"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { toast } from "@/components/ui/toast"

type TrashedTest = {
  id: number
  title: string
  examName: string | null
  totalTests: number | null
  totalQuestions: number | null
  studentsEnrolled: number | null
  wasEverPublished: boolean | null
  deletedAt: string | null
  price: number
  testItemsCount: number
  daysRemaining: number
}

type TrashedItem = {
  id: number
  title: string
  subject: string | null
  durationMinutes: number | null
  deletedAt: string | null
  daysRemaining: number
  parentTestId: number
  parentTestTitle: string
  questionsCount: number
}

function Days({ n }: { n: number }) {
  return (
    <Badge variant={n <= 3 ? "destructive" : "secondary"}>
      {n} day{n === 1 ? "" : "s"} left
    </Badge>
  )
}

export default function TrashPage() {
  const { data, error, loading, reload } = useLoad(
    () =>
      teacherApi<{
        trashedTests: TrashedTest[]
        trashedTestItems: TrashedItem[]
      }>("teacher/trash/list"),
    []
  )
  const act = useAction()

  async function restore(
    body: { testId?: number; testItemId?: number },
    title: string
  ) {
    const res = await act.run(() =>
      teacherApi<{ message?: string }>("teacher/trash/restore", body)
    )
    if (res) {
      toast.add({ title: "Restored", description: res.message || title })
      reload()
    }
  }

  async function remove(
    body: { testId?: number; testItemId?: number },
    title: string
  ) {
    const res = await act.run(() => teacherApi("teacher/trash/delete", body))
    if (res) {
      toast.add({ title: "Deleted for good", description: title })
      reload()
    }
  }

  const tests = data?.trashedTests ?? []
  const items = data?.trashedTestItems ?? []

  return (
    <div>
      <PageTitle>Trash</PageTitle>
      <p className="mb-4 text-sm text-muted-foreground">
        Deleted test series and tests stay here for a limited time before they
        are removed for good.
      </p>
      <ErrorText>{error || act.error}</ErrorText>
      {loading && !data ? (
        <Loading />
      ) : (
        <Tabs defaultValue="series">
          <TabsList>
            <TabsTrigger value="series">
              Test series ({tests.length})
            </TabsTrigger>
            <TabsTrigger value="tests">Tests ({items.length})</TabsTrigger>
          </TabsList>
          <TabsContent value="series">
            <Section>
              <Table
                rows={tests}
                rowKey={(t) => t.id}
                empty="No deleted test series."
                columns={[
                  { label: "Title", render: (t) => t.title },
                  { label: "Exam", render: (t) => t.examName ?? "-" },
                  { label: "Tests", render: (t) => t.testItemsCount },
                  { label: "Students", render: (t) => t.studentsEnrolled ?? 0 },
                  { label: "Price", render: (t) => money(t.price) },
                  { label: "Deleted", render: (t) => date(t.deletedAt) },
                  {
                    label: "Expires",
                    render: (t) => <Days n={t.daysRemaining} />,
                  },
                  {
                    label: "",
                    render: (t) => (
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={act.busy}
                          onClick={() => restore({ testId: t.id }, t.title)}
                        >
                          Restore
                        </Button>
                        <ConfirmButton
                          disabled={act.busy}
                          message={`Delete "${t.title}" for good? This cannot be undone.`}
                          onConfirm={() => remove({ testId: t.id }, t.title)}
                        >
                          Delete forever
                        </ConfirmButton>
                      </div>
                    ),
                  },
                ]}
              />
            </Section>
          </TabsContent>
          <TabsContent value="tests">
            <Section>
              <Table
                rows={items}
                rowKey={(t) => t.id}
                empty="No deleted tests."
                columns={[
                  { label: "Title", render: (t) => t.title },
                  { label: "Series", render: (t) => t.parentTestTitle },
                  { label: "Subject", render: (t) => t.subject ?? "-" },
                  { label: "Questions", render: (t) => t.questionsCount },
                  {
                    label: "Duration",
                    render: (t) =>
                      t.durationMinutes ? `${t.durationMinutes} min` : "-",
                  },
                  { label: "Deleted", render: (t) => date(t.deletedAt) },
                  {
                    label: "Expires",
                    render: (t) => <Days n={t.daysRemaining} />,
                  },
                  {
                    label: "",
                    render: (t) => (
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={act.busy}
                          onClick={() => restore({ testItemId: t.id }, t.title)}
                        >
                          Restore
                        </Button>
                        <ConfirmButton
                          disabled={act.busy}
                          message={`Delete "${t.title}" for good? This cannot be undone.`}
                          onConfirm={() =>
                            remove({ testItemId: t.id }, t.title)
                          }
                        >
                          Delete forever
                        </ConfirmButton>
                      </div>
                    ),
                  },
                ]}
              />
            </Section>
          </TabsContent>
        </Tabs>
      )}
    </div>
  )
}
