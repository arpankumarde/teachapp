"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Checkbox as UiCheckbox } from "@/components/ui/checkbox"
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
  Textarea,
  date,
  money,
  useAction,
  useLoad,
} from "@/components/dash"
import { qs, teacherApi } from "@/lib/client"
import {
  Pager,
  StatusBadge,
  VISIBILITY_OPTIONS,
  confirmBundleUnpublish,
  notify,
} from "../live-tests/_shared/content"

type Note = {
  id: number
  title: string
  status: string | null
  isPublished: boolean | null
  price: number
  discountPrice: string | number | null
  pageCount: number | null
  totalPurchases: number | null
  visibility: string
  inReview: boolean
  rejection: { reason: string | null } | null
  updatedAt: string | null
}

type ListOutput = {
  products: Note[]
  total: number
  statusCounts: Record<string, number>
}

type BulkOutput = {
  succeeded: number[]
  failed: { id: number; title?: string; reason: string }[]
  unpublishedBundles: { title: string }[]
  published: boolean
}

const TABS = [
  { value: "all", label: "All" },
  { value: "published", label: "Published" },
  { value: "draft", label: "Draft" },
  { value: "unpublished", label: "Unpublished" },
]
const LIMIT = 20

export default function NotesPage() {
  const [tab, setTab] = useState("all")
  const [search, setSearch] = useState("")
  const [query, setQuery] = useState("")
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<number[]>([])
  const [bulkAction, setBulkAction] = useState("publish")
  const [creating, setCreating] = useState(false)
  const act = useAction()

  const list = useLoad(
    () =>
      teacherApi<ListOutput>(
        "teacher/products/list" +
          qs({
            status: tab === "all" ? undefined : tab,
            search: query,
            page,
            limit: LIMIT,
          })
      ),
    [tab, query, page]
  )

  const afterChange = () => {
    setSelected([])
    list.reload()
  }

  const publish = async (n: Note) => {
    const res = await act.run(() =>
      teacherApi<{ message: string; published: boolean }>(
        "teacher/products/publish",
        { id: n.id }
      )
    )
    if (res) {
      notify(res.published ? "Published" : "Submitted for review", res.message)
      afterChange()
    }
  }

  const unpublish = async (n: Note) => {
    const res = await act.run(async () => {
      const confirm = await confirmBundleUnpublish("digital_product", [n.id])
      if (confirm === null) return null
      return teacherApi<{ unpublishedBundles: { title: string }[] }>(
        "teacher/products/unpublish",
        { id: n.id, confirmBundleUnpublish: confirm || undefined }
      )
    })
    if (res) {
      notify(
        "Unpublished",
        res.unpublishedBundles?.length
          ? `Also unpublished: ${res.unpublishedBundles.map((b) => b.title).join(", ")}`
          : undefined
      )
      afterChange()
    }
  }

  const remove = async (n: Note) => {
    const res = await act.run(() =>
      teacherApi<{ message: string }>("teacher/products/delete", { id: n.id })
    )
    if (res) {
      notify("Note deleted", res.message)
      afterChange()
    }
  }

  const runBulk = async () => {
    if (!selected.length) return
    const res = await act.run(async () => {
      let confirm = false
      if (bulkAction !== "publish") {
        const c = await confirmBundleUnpublish("digital_product", selected)
        if (c === null) return null
        confirm = c
      }
      return teacherApi<BulkOutput>("teacher/products/bulk", {
        ids: selected,
        action: bulkAction,
        confirmBundleUnpublish: confirm || undefined,
      })
    })
    if (res) {
      const failed = res.failed
        .map((f) => `${f.title ?? f.id}: ${f.reason}`)
        .join("; ")
      notify(
        `${res.succeeded.length} updated${res.failed.length ? `, ${res.failed.length} failed` : ""}`,
        failed || undefined
      )
      afterChange()
    }
  }

  const rows = list.data?.products ?? []
  const allSelected =
    rows.length > 0 && rows.every((r) => selected.includes(r.id))

  return (
    <>
      <PageTitle
        actions={<Button onClick={() => setCreating(true)}>New note</Button>}
      >
        Study notes
      </PageTitle>

      <Tabs
        value={tab}
        onValueChange={(v) => {
          setTab(String(v))
          setPage(1)
          setSelected([])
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
          placeholder="Search title, category or exam"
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
        {selected.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm">{selected.length} selected</span>
            <div className="w-40">
              <Select
                value={bulkAction}
                options={[
                  { value: "publish", label: "Publish" },
                  { value: "unpublish", label: "Unpublish" },
                  { value: "archive", label: "Archive" },
                ]}
                onChange={(e) => setBulkAction(e.target.value)}
              />
            </div>
            <Button size="sm" disabled={act.busy} onClick={runBulk}>
              Apply
            </Button>
          </div>
        )}
        {list.data && (
          <>
            {rows.length > 0 && (
              <Checkbox
                label="Select all on this page"
                checked={allSelected}
                onCheckedChange={(v) =>
                  setSelected(v ? rows.map((r) => r.id) : [])
                }
              />
            )}
            <Table
              rows={rows}
              rowKey={(n) => n.id}
              empty="No study notes here yet."
              columns={[
                {
                  label: "Select",
                  render: (n) => (
                    <UiCheckbox
                      aria-label={`Select ${n.title}`}
                      checked={selected.includes(n.id)}
                      onCheckedChange={(v) =>
                        setSelected((s) =>
                          v ? [...s, n.id] : s.filter((x) => x !== n.id)
                        )
                      }
                    />
                  ),
                },
                {
                  label: "Title",
                  render: (n) => (
                    <div className="flex flex-col gap-1">
                      <Link
                        href={`/dashboard/notes/${n.id}`}
                        className="font-medium underline-offset-4 hover:underline"
                      >
                        {n.title}
                      </Link>
                      {n.visibility === "unlisted" && (
                        <Badge variant="outline">Unlisted</Badge>
                      )}
                      {n.rejection && (
                        <span className="text-xs text-red-700">
                          Rejected: {n.rejection.reason ?? "no reason given"}
                        </span>
                      )}
                    </div>
                  ),
                },
                {
                  label: "Status",
                  render: (n) => (
                    <div className="flex flex-col gap-1">
                      <StatusBadge status={n.status ?? "draft"} />
                      {n.inReview && <StatusBadge status="in_review" />}
                    </div>
                  ),
                },
                {
                  label: "Price",
                  render: (n) => (n.price > 0 ? money(n.price) : "Free"),
                },
                { label: "Pages", render: (n) => n.pageCount ?? "-" },
                { label: "Sales", render: (n) => n.totalPurchases ?? 0 },
                { label: "Updated", render: (n) => date(n.updatedAt) },
                {
                  label: "Actions",
                  render: (n) => (
                    <div className="flex flex-wrap gap-2">
                      <LinkButton href={`/dashboard/notes/${n.id}`}>
                        Edit
                      </LinkButton>
                      {n.status !== "published" && !n.inReview && (
                        <Button
                          size="sm"
                          disabled={act.busy}
                          onClick={() => publish(n)}
                        >
                          Publish
                        </Button>
                      )}
                      {n.status === "published" && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={act.busy}
                          onClick={() => unpublish(n)}
                        >
                          Unpublish
                        </Button>
                      )}
                      <ConfirmButton
                        disabled={act.busy}
                        message={`Delete "${n.title}"?`}
                        onConfirm={() => remove(n)}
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

      <CreateNoteDialog open={creating} onOpenChange={setCreating} />
    </>
  )
}

function CreateNoteDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const router = useRouter()
  const act = useAction()
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [price, setPrice] = useState("0")
  const [visibility, setVisibility] = useState("public")

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const res = await act.run(() =>
      teacherApi<{ id: number }>("teacher/products/create", {
        title,
        description,
        price: Number(price) || 0,
        visibility,
        files: [],
      })
    )
    if (res) {
      notify("Note created", "Upload the PDF files, then publish.")
      onOpenChange(false)
      router.push(`/dashboard/notes/${res.id}`)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New study note</DialogTitle>
          <DialogDescription>
            Create a draft, then upload its PDFs on the next page.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="flex flex-col gap-3">
          <Field label="Title">
            <Input
              required
              minLength={3}
              maxLength={255}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </Field>
          <Field label="Description" hint="At least 10 characters.">
            <Textarea
              required
              minLength={10}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </Field>
          <Field label="Price (Rs)" hint="0 makes it free.">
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
