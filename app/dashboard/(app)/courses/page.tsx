"use client"

import Link from "next/link"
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
  Select,
  Table,
  date,
  money,
  useAction,
  useLoad,
} from "@/components/dash"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { toast } from "@/components/ui/toast"
import {
  LEVELS,
  coursesApi,
  type Course,
  type CourseLevel,
  type Visibility,
} from "./_components/api"
import {
  CourseStatusBadge,
  PublishControls,
} from "./_components/publish-controls"

function CreateCourseDialog() {
  const router = useRouter()
  const action = useAction()
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState("")
  const [level, setLevel] = useState<CourseLevel>("beginner")
  const [price, setPrice] = useState("0")
  const [visibility, setVisibility] = useState<Visibility>("public")

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const created = await action.run(() =>
      coursesApi.create({
        title: title.trim(),
        level,
        price: Number(price) || 0,
        visibility,
      })
    )
    if (!created) return
    toast.add({ title: "Course created", description: created.title })
    router.push(`/dashboard/courses/${created.id}`)
  }

  return (
    <Dialog open={open} onOpenChange={(o) => setOpen(o)}>
      <DialogTrigger render={<Button />}>New course</DialogTrigger>
      <DialogContent>
        <form onSubmit={submit} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>New course</DialogTitle>
            <DialogDescription>
              It starts as a draft. Add the description, cover and lessons next.
            </DialogDescription>
          </DialogHeader>
          <Field label="Title">
            <Input
              required
              minLength={3}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </Field>
          <Field label="Level">
            <Select
              value={level}
              onChange={(e) => setLevel(e.target.value as CourseLevel)}
              options={LEVELS}
            />
          </Field>
          <Field label="Price (Rs)" hint="0 makes the course free.">
            <Input
              type="number"
              min={0}
              step="0.01"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
            />
          </Field>
          <Field label="Visibility">
            <Select
              value={visibility}
              onChange={(e) => setVisibility(e.target.value as Visibility)}
              options={[
                { value: "public", label: "Public" },
                { value: "unlisted", label: "Unlisted (link only)" },
              ]}
            />
          </Field>
          <ErrorText>{action.error}</ErrorText>
          <DialogFooter>
            <Button type="submit" disabled={action.busy}>
              {action.busy ? "Creating..." : "Create course"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default function CoursesPage() {
  const list = useLoad(() => coursesApi.list())
  const del = useAction()

  const remove = async (c: Course) => {
    const res = await del.run(() => coursesApi.remove(c.id))
    if (!res) return
    toast.add({ title: "Course deleted", description: c.title })
    list.reload()
  }

  return (
    <div>
      <PageTitle actions={<CreateCourseDialog />}>Courses</PageTitle>
      <ErrorText>{list.error ?? del.error}</ErrorText>
      {list.loading && !list.data ? (
        <Loading />
      ) : (
        <Table
          rows={list.data ?? []}
          rowKey={(c) => c.id}
          empty="No courses yet. Create your first one."
          columns={[
            {
              label: "Course",
              render: (c) => (
                <div className="flex flex-col gap-1">
                  <Link
                    href={`/dashboard/courses/${c.id}`}
                    className="font-medium underline-offset-4 hover:underline"
                  >
                    {c.title}
                  </Link>
                  {c.rejection?.reason && (
                    <span className="text-xs text-destructive">
                      Rejected: {c.rejection.reason}
                    </span>
                  )}
                </div>
              ),
            },
            {
              label: "Status",
              render: (c) => <CourseStatusBadge course={c} />,
            },
            {
              label: "Price",
              render: (c) =>
                c.price === 0
                  ? "Free"
                  : c.discountPrice !== null
                    ? `${money(c.discountPrice)} (was ${money(c.price)})`
                    : money(c.price),
            },
            {
              label: "Content",
              render: (c) =>
                `${c.sectionsCount} sections, ${c.lessonsCount} lessons`,
            },
            { label: "Updated", render: (c) => date(c.updatedAt) },
            {
              label: "Actions",
              render: (c) => (
                <div className="flex flex-wrap items-start gap-2">
                  <LinkButton href={`/dashboard/courses/${c.id}`}>
                    Edit
                  </LinkButton>
                  <PublishControls course={c} onChanged={list.reload} />
                  <ConfirmButton
                    disabled={del.busy}
                    message={`Delete "${c.title}"? This cannot be undone.`}
                    onConfirm={() => remove(c)}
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
