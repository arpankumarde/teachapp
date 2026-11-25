"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"
import {
  Button,
  ConfirmButton,
  ErrorText,
  Field,
  Input,
  LinkButton,
  Loading,
  PageTitle,
  Table,
  money,
  useAction,
  useLoad,
} from "@/components/dash"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { toast } from "@/components/ui/toast"
import { teacherApi } from "@/lib/client"
import { PublishControls, StatusBadge } from "./_components/publish-controls"
import { SeriesForm } from "./_components/series-form"
import type { TeacherTest } from "./_lib/api"

function QuickCreate({ onCreated }: { onCreated: (id: number) => void }) {
  const [title, setTitle] = useState("")
  const [count, setCount] = useState("1")
  const { busy, error, run } = useAction()
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={async (e) => {
        e.preventDefault()
        const res = await run(() =>
          teacherApi<{ id: number }>("teacher/tests/create-with-items", {
            title: title.trim(),
            itemCount: Number(count),
          })
        )
        if (res) onCreated(res.id)
      }}
    >
      <Field label="Series title">
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          minLength={3}
          placeholder="e.g. SSC CGL Tier 1 Full Mock Tests"
        />
      </Field>
      <Field
        label="Number of tests"
        hint="Creates empty tests named Test 1, Test 2 and so on (1 to 50)"
      >
        <Input
          type="number"
          min={1}
          max={50}
          value={count}
          onChange={(e) => setCount(e.target.value)}
        />
      </Field>
      <ErrorText>{error}</ErrorText>
      <div>
        <Button type="submit" disabled={busy}>
          {busy ? "Creating..." : "Create and add questions"}
        </Button>
      </div>
    </form>
  )
}

export default function TestsPage() {
  const router = useRouter()
  const tests = useLoad(() => teacherApi<TeacherTest[]>("teacher/tests/list"))
  const del = useAction()
  const [open, setOpen] = useState(false)

  const created = (id: number) => {
    setOpen(false)
    toast.add({ title: "Test series created" })
    router.push(`/dashboard/tests/${id}`)
  }

  return (
    <div>
      <PageTitle
        actions={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger render={<Button />}>New test series</DialogTrigger>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
              <DialogHeader>
                <DialogTitle>New test series</DialogTitle>
                <DialogDescription>
                  Start quickly with empty tests, or fill in every detail now.
                </DialogDescription>
              </DialogHeader>
              <Tabs defaultValue="quick">
                <TabsList>
                  <TabsTrigger value="quick">Quick start</TabsTrigger>
                  <TabsTrigger value="full">Full details</TabsTrigger>
                </TabsList>
                <TabsContent value="quick" className="pt-4">
                  <QuickCreate onCreated={created} />
                </TabsContent>
                <TabsContent value="full" className="pt-4">
                  <SeriesForm onSaved={(t) => created(t.id)} />
                </TabsContent>
              </Tabs>
            </DialogContent>
          </Dialog>
        }
      >
        Test series
      </PageTitle>

      <ErrorText>{tests.error || del.error}</ErrorText>
      {tests.loading && !tests.data ? (
        <Loading />
      ) : (
        <Table
          rows={tests.data ?? []}
          rowKey={(t) => t.id}
          empty="No test series yet. Create your first one."
          columns={[
            {
              label: "Title",
              render: (t) => (
                <div className="flex flex-col gap-1">
                  <span className="font-medium">{t.title}</span>
                  {t.rejection?.reason && (
                    <span className="text-xs text-destructive">
                      Rejected: {t.rejection.reason}
                    </span>
                  )}
                </div>
              ),
            },
            { label: "Status", render: (t) => <StatusBadge test={t} /> },
            { label: "Tests", render: (t) => t.testItemsCount },
            { label: "Questions", render: (t) => t.totalQuestions },
            {
              label: "Price",
              render: (t) =>
                t.isFree
                  ? "Free"
                  : t.discountPrice != null
                    ? `${money(t.discountPrice)} (was ${money(t.price)})`
                    : money(t.price),
            },
            { label: "Students", render: (t) => t.studentsEnrolled },
            {
              label: "Actions",
              render: (t) => (
                <div className="flex flex-wrap items-start gap-2">
                  <LinkButton href={`/dashboard/tests/${t.id}`}>
                    Open
                  </LinkButton>
                  <PublishControls test={t} onChanged={tests.reload} />
                  <ConfirmButton
                    message={`Delete "${t.title}"? It moves to Trash.`}
                    disabled={del.busy}
                    onConfirm={async () => {
                      const ok = await del.run(() =>
                        teacherApi("teacher/tests/delete", { testId: t.id })
                      )
                      if (ok) tests.reload()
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
    </div>
  )
}
