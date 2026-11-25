"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Button,
  Checkbox,
  ConfirmButton,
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
  money,
  useAction,
  useLoad,
} from "@/components/dash"
import { qs, teacherApi } from "@/lib/client"
import { DuplicateLiveTestDialog } from "./_shared/duplicate-dialog"
import {
  Pager,
  StatusBadge,
  VISIBILITY_OPTIONS,
  fromLocalInput,
  notify,
} from "./_shared/content"

type LiveTestItem = {
  id: number
  mockTestId: number
  title: string
  slug: string
  status: string
  isActive: boolean
  inReview: boolean
  rejection: { reason: string | null } | null
  visibility: string
  startTime: string | null
  endTime: string
  registrationDeadline: string | null
  maxSeats: number
  enrolledCount: number
  price: number
  isFree: boolean
  hasPrizes: boolean
  totalPrizePool: number
}

type ListOutput = {
  tests: LiveTestItem[]
  total: number
  page: number
  limit: number
  tabCounts: Record<string, number>
}

const TABS = ["all", "published", "draft", "unpublished"] as const
const SCHEDULES = [
  { value: "", label: "Any schedule" },
  { value: "upcoming", label: "Upcoming" },
  { value: "live", label: "Live now" },
  { value: "closed", label: "Registration closed" },
  { value: "ended", label: "Ended" },
]
const LIMIT = 20

export default function LiveTestsPage() {
  const [tab, setTab] = useState<string>("all")
  const [schedule, setSchedule] = useState("")
  const [page, setPage] = useState(1)
  const [creating, setCreating] = useState(false)
  const [duplicating, setDuplicating] = useState<LiveTestItem | null>(null)
  const act = useAction()

  const list = useLoad(
    () =>
      teacherApi<ListOutput>(
        "teacher/live-tests/list" +
          qs({
            tab,
            schedule: tab === "published" ? schedule : undefined,
            page,
            limit: LIMIT,
          })
      ),
    [tab, schedule, page]
  )

  const remove = async (t: LiveTestItem) => {
    const res = await act.run(() =>
      teacherApi("teacher/live-tests/delete", { id: t.id })
    )
    if (res) {
      notify("Live test deleted")
      list.reload()
    }
  }

  const publish = async (t: LiveTestItem) => {
    const res = await act.run(() =>
      teacherApi<{ message: string; published: boolean }>(
        "teacher/live-tests/publish",
        { testId: t.mockTestId }
      )
    )
    if (res) {
      notify(res.published ? "Published" : "Submitted for review", res.message)
      list.reload()
    }
  }

  const unpublish = async (t: LiveTestItem) => {
    const res = await act.run(() =>
      teacherApi<{ message: string }>("teacher/live-tests/unpublish", {
        id: t.id,
      })
    )
    if (res) {
      notify("Unpublished", res.message)
      list.reload()
    }
  }

  return (
    <>
      <PageTitle
        actions={
          <Button onClick={() => setCreating(true)}>New live test</Button>
        }
      >
        Live tests
      </PageTitle>

      <Tabs
        value={tab}
        onValueChange={(v) => {
          setTab(String(v))
          setPage(1)
        }}
        className="mb-4"
      >
        <TabsList>
          {TABS.map((t) => (
            <TabsTrigger key={t} value={t}>
              {t[0].toUpperCase() + t.slice(1)}
              {list.data?.tabCounts?.[t] !== undefined &&
                ` (${list.data.tabCounts[t]})`}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {tab === "published" && (
        <div className="mb-4 max-w-xs">
          <Select
            value={schedule}
            options={SCHEDULES}
            onChange={(e) => {
              setSchedule(e.target.value)
              setPage(1)
            }}
          />
        </div>
      )}

      <Section>
        <ErrorText>{list.error || act.error}</ErrorText>
        {list.loading && <Loading />}
        {list.data && (
          <>
            <Table
              rows={list.data.tests}
              rowKey={(t) => t.id}
              empty="No live tests here yet."
              columns={[
                {
                  label: "Title",
                  render: (t) => (
                    <div className="flex flex-col gap-1">
                      <Link
                        href={`/dashboard/live-tests/${t.id}`}
                        className="font-medium underline-offset-4 hover:underline"
                      >
                        {t.title}
                      </Link>
                      {t.visibility === "unlisted" && (
                        <Badge variant="outline">Unlisted</Badge>
                      )}
                      {t.rejection && (
                        <span className="text-xs text-red-700">
                          Rejected: {t.rejection.reason ?? "no reason given"}
                        </span>
                      )}
                    </div>
                  ),
                },
                {
                  label: "Status",
                  render: (t) => (
                    <div className="flex flex-col gap-1">
                      <StatusBadge status={t.status} />
                      {t.inReview && <StatusBadge status="in_review" />}
                    </div>
                  ),
                },
                {
                  label: "Schedule",
                  render: (t) => (
                    <div className="text-xs">
                      <div>Starts: {date(t.startTime)}</div>
                      <div>Ends: {date(t.endTime)}</div>
                    </div>
                  ),
                },
                {
                  label: "Seats",
                  render: (t) => `${t.enrolledCount} / ${t.maxSeats}`,
                },
                {
                  label: "Price",
                  render: (t) => (t.isFree ? "Free" : money(t.price)),
                },
                {
                  label: "Actions",
                  render: (t) => (
                    <div className="flex flex-wrap gap-2">
                      <LinkButton href={`/dashboard/live-tests/${t.id}`}>
                        Manage
                      </LinkButton>
                      <LinkButton href={`/dashboard/tests/${t.mockTestId}`}>
                        Questions
                      </LinkButton>
                      {!t.isActive && !t.inReview && (
                        <Button
                          size="sm"
                          disabled={act.busy}
                          onClick={() => publish(t)}
                        >
                          Publish
                        </Button>
                      )}
                      {t.isActive && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={act.busy}
                          onClick={() => unpublish(t)}
                        >
                          Unpublish
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setDuplicating(t)}
                      >
                        Duplicate
                      </Button>
                      <ConfirmButton
                        disabled={act.busy}
                        message={`Delete "${t.title}"?`}
                        onConfirm={() => remove(t)}
                      >
                        Delete
                      </ConfirmButton>
                    </div>
                  ),
                },
              ]}
            />
            <Pager
              page={page}
              total={list.data.total}
              limit={LIMIT}
              onPage={setPage}
            />
          </>
        )}
      </Section>

      <CreateLiveTestDialog open={creating} onOpenChange={setCreating} />
      <DuplicateLiveTestDialog
        test={duplicating}
        onClose={() => setDuplicating(null)}
      />
    </>
  )
}

function CreateLiveTestDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const router = useRouter()
  const act = useAction()
  const [f, setF] = useState({
    title: "",
    startTime: "",
    endTime: "",
    registrationDeadline: "",
    durationMinutes: "60",
    maxSeats: "1000",
    price: "0",
    isFree: true,
    visibility: "public",
  })
  const set = (k: keyof typeof f, v: string | boolean) =>
    setF((p) => ({ ...p, [k]: v }))

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const res = await act.run(() =>
      teacherApi<{ id: number }>("teacher/live-tests/create", {
        title: f.title,
        startTime: fromLocalInput(f.startTime),
        endTime: fromLocalInput(f.endTime),
        registrationDeadline: fromLocalInput(f.registrationDeadline),
        durationMinutes: Number(f.durationMinutes),
        maxSeats: Number(f.maxSeats),
        price: f.isFree ? 0 : Number(f.price),
        isFree: f.isFree,
        visibility: f.visibility,
      })
    )
    if (res) {
      notify("Live test created", "Add questions, then publish it.")
      onOpenChange(false)
      router.push(`/dashboard/live-tests/${res.id}`)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>New live test</DialogTitle>
          <DialogDescription>
            A live test gets its own question paper. Add the questions after
            creating it.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="flex flex-col gap-3">
          <Field label="Title">
            <Input
              required
              minLength={3}
              maxLength={100}
              value={f.title}
              onChange={(e) => set("title", e.target.value)}
            />
          </Field>
          <Field label="Start time" hint="Leave empty to open at publish.">
            <Input
              type="datetime-local"
              value={f.startTime}
              onChange={(e) => set("startTime", e.target.value)}
            />
          </Field>
          <Field label="End time">
            <Input
              type="datetime-local"
              required
              value={f.endTime}
              onChange={(e) => set("endTime", e.target.value)}
            />
          </Field>
          <Field label="Registration deadline" hint="Must be before the start.">
            <Input
              type="datetime-local"
              value={f.registrationDeadline}
              onChange={(e) => set("registrationDeadline", e.target.value)}
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Duration (minutes)">
              <Input
                type="number"
                min={1}
                value={f.durationMinutes}
                onChange={(e) => set("durationMinutes", e.target.value)}
              />
            </Field>
            <Field label="Seats">
              <Input
                type="number"
                min={1}
                value={f.maxSeats}
                onChange={(e) => set("maxSeats", e.target.value)}
              />
            </Field>
          </div>
          <Checkbox
            label="Free to join"
            checked={f.isFree}
            onCheckedChange={(v) => set("isFree", v)}
          />
          {!f.isFree && (
            <Field label="Price (Rs)">
              <Input
                type="number"
                min={0}
                value={f.price}
                onChange={(e) => set("price", e.target.value)}
              />
            </Field>
          )}
          <Field label="Visibility">
            <Select
              value={f.visibility}
              options={VISIBILITY_OPTIONS}
              onChange={(e) => set("visibility", e.target.value)}
            />
          </Field>
          <ErrorText>{act.error}</ErrorText>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={act.busy}>
              {act.busy ? "Creating..." : "Create"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
