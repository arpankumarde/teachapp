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
  money,
  useAction,
  useLoad,
} from "@/components/dash"
import { qs, teacherApi } from "@/lib/client"
import {
  Pager,
  StatusBadge,
  VISIBILITY_OPTIONS,
  notify,
} from "../live-tests/_shared/content"

type Bundle = {
  id: number
  title: string
  isPublished: boolean
  wasEverPublished: boolean
  visibility: string
  price: number
  originalPrice: number
  currentOriginalPrice: number
  itemCount: number
  studentsEnrolled: number
  inReview: boolean
  rejection: { reason: string | null } | null
}

type ListOutput = {
  bundles: Bundle[]
  total: number
  statusCounts: Record<string, number>
}

const TABS = [
  { value: "all", label: "All" },
  { value: "published", label: "Published" },
  { value: "draft", label: "Draft" },
  { value: "unpublished", label: "Unpublished" },
]
const LIMIT = 20

export default function BundlesPage() {
  const [tab, setTab] = useState("all")
  const [search, setSearch] = useState("")
  const [query, setQuery] = useState("")
  const [page, setPage] = useState(1)
  const [creating, setCreating] = useState(false)
  const act = useAction()

  const list = useLoad(
    () =>
      teacherApi<ListOutput>(
        "teacher/bundles/list" +
          qs({
            status: tab === "all" ? undefined : tab,
            search: query,
            page,
            limit: LIMIT,
          })
      ),
    [tab, query, page]
  )

  const setPublished = async (b: Bundle, publish: boolean) => {
    const res = await act.run(() =>
      teacherApi<{ message: string }>("teacher/bundles/publish", {
        bundleId: b.id,
        publish,
      })
    )
    if (res) {
      notify(publish ? "Bundle published" : "Bundle unpublished", res.message)
      list.reload()
    }
  }

  const remove = async (b: Bundle) => {
    const res = await act.run(() =>
      teacherApi<{ message: string }>("teacher/bundles/delete", {
        bundleId: b.id,
      })
    )
    if (res) {
      notify("Bundle deleted", res.message)
      list.reload()
    }
  }

  return (
    <>
      <PageTitle
        actions={<Button onClick={() => setCreating(true)}>New bundle</Button>}
      >
        Bundles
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
            <TabsTrigger key={t.value} value={t.value}>
              {t.label}
              {list.data?.statusCounts?.[t.value] !== undefined &&
                ` (${list.data.statusCounts[t.value]})`}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <form
        className="mb-4 flex max-w-md gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          setQuery(search.trim())
          setPage(1)
        }}
      >
        <Input
          placeholder="Search by title"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Button type="submit" variant="outline">
          Search
        </Button>
      </form>

      <Section>
        <ErrorText>{list.error || act.error}</ErrorText>
        {list.loading && <Loading />}
        {list.data && (
          <>
            <Table
              rows={list.data.bundles}
              rowKey={(b) => b.id}
              empty="No bundles here yet."
              columns={[
                {
                  label: "Title",
                  render: (b) => (
                    <div className="flex flex-col gap-1">
                      <Link
                        href={`/dashboard/bundles/${b.id}`}
                        className="font-medium underline-offset-4 hover:underline"
                      >
                        {b.title}
                      </Link>
                      {b.visibility === "unlisted" && (
                        <Badge variant="outline">Unlisted</Badge>
                      )}
                      {b.rejection && (
                        <span className="text-xs text-red-700">
                          Rejected: {b.rejection.reason ?? "no reason given"}
                        </span>
                      )}
                    </div>
                  ),
                },
                {
                  label: "Status",
                  render: (b) => (
                    <div className="flex flex-col gap-1">
                      <StatusBadge
                        status={
                          b.isPublished
                            ? "published"
                            : b.wasEverPublished
                              ? "unpublished"
                              : "draft"
                        }
                      />
                      {b.inReview && <StatusBadge status="in_review" />}
                    </div>
                  ),
                },
                { label: "Items", render: (b) => b.itemCount },
                {
                  label: "Price",
                  render: (b) => (
                    <div className="flex flex-col">
                      <span>{money(b.price)}</span>
                      <span className="text-xs text-muted-foreground">
                        Items worth {money(b.currentOriginalPrice)}
                      </span>
                    </div>
                  ),
                },
                { label: "Students", render: (b) => b.studentsEnrolled },
                {
                  label: "Actions",
                  render: (b) => (
                    <div className="flex flex-wrap gap-2">
                      <LinkButton href={`/dashboard/bundles/${b.id}`}>
                        Edit
                      </LinkButton>
                      {!b.isPublished && !b.inReview && (
                        <Button
                          size="sm"
                          disabled={act.busy}
                          onClick={() => setPublished(b, true)}
                        >
                          Publish
                        </Button>
                      )}
                      {b.isPublished && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={act.busy}
                          onClick={() => setPublished(b, false)}
                        >
                          Unpublish
                        </Button>
                      )}
                      <ConfirmButton
                        disabled={act.busy}
                        message={`Delete "${b.title}"?`}
                        onConfirm={() => remove(b)}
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

      <CreateBundleDialog open={creating} onOpenChange={setCreating} />
    </>
  )
}

function CreateBundleDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const router = useRouter()
  const act = useAction()
  const [title, setTitle] = useState("")
  const [price, setPrice] = useState("0")
  const [visibility, setVisibility] = useState("public")

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const res = await act.run(() =>
      teacherApi<{ id: number }>("teacher/bundles/create", {
        title,
        price: Number(price) || 0,
        visibility,
      })
    )
    if (res) {
      notify("Bundle created", "Pick the items it holds, then publish.")
      onOpenChange(false)
      router.push(`/dashboard/bundles/${res.id}`)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New bundle</DialogTitle>
          <DialogDescription>
            A bundle sells two or more of your courses, test series and notes
            together.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="flex flex-col gap-3">
          <Field label="Title">
            <Input
              required
              minLength={3}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </Field>
          <Field label="Bundle price (Rs)">
            <Input
              type="number"
              min={0}
              value={price}
              onChange={(e) => setPrice(e.target.value)}
            />
          </Field>
          <Field label="Visibility">
            <Select
              value={visibility}
              options={VISIBILITY_OPTIONS}
              onChange={(e) => setVisibility(e.target.value)}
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
              Create
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
