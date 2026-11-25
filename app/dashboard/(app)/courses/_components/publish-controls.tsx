"use client"

import { useState } from "react"
import { Button, ErrorText, useAction } from "@/components/dash"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { toast } from "@/components/ui/toast"
import {
  coursesApi,
  courseStatusLabel,
  unpublishCourse,
  type Course,
} from "./api"

export function CourseStatusBadge({ course }: { course: Course }) {
  const label = courseStatusLabel(course)
  const variant =
    course.status === "published"
      ? "default"
      : label === "Rejected"
        ? "destructive"
        : course.inReview
          ? "secondary"
          : "outline"
  return <Badge variant={variant}>{label}</Badge>
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  busy,
  onConfirm,
  onOpenChange,
}: {
  open: boolean
  title: string
  description: string
  confirmLabel: string
  busy?: boolean
  onConfirm: () => void
  onOpenChange: (open: boolean) => void
}) {
  return (
    <AlertDialog open={open} onOpenChange={(o) => onOpenChange(o)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={busy}
            onClick={onConfirm}
          >
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

// Publish (or submit for review) and unpublish, with the bundle confirmation
// Testkart asks for when a published bundle holds the course.
export function PublishControls({
  course,
  onChanged,
}: {
  course: Course
  onChanged: () => void
}) {
  const action = useAction()
  const [bundleWarning, setBundleWarning] = useState<string | null>(null)

  const publish = async () => {
    const res = await action.run(() => coursesApi.publish(course.id))
    if (!res) return
    toast.add({
      title: res.published ? "Course published" : "Submitted for review",
      description: res.message,
    })
    onChanged()
  }

  const unpublish = async (confirmed: boolean) => {
    const res = await action.run(() => unpublishCourse(course.id, confirmed))
    if (!res) return
    if ("confirm" in res) {
      setBundleWarning(res.confirm)
      return
    }
    setBundleWarning(null)
    toast.add({ title: "Course unpublished" })
    onChanged()
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        {course.status === "published" ? (
          <Button
            size="sm"
            variant="outline"
            disabled={action.busy}
            onClick={() => unpublish(false)}
          >
            Unpublish
          </Button>
        ) : (
          <Button
            size="sm"
            disabled={action.busy || course.inReview}
            onClick={publish}
          >
            {course.inReview ? "In review" : "Publish"}
          </Button>
        )}
      </div>
      <ErrorText>{action.error}</ErrorText>
      <ConfirmDialog
        open={bundleWarning !== null}
        title="Unpublish bundles too?"
        description={bundleWarning ?? ""}
        confirmLabel="Unpublish course and bundles"
        busy={action.busy}
        onConfirm={() => unpublish(true)}
        onOpenChange={(o) => {
          if (!o) setBundleWarning(null)
        }}
      />
    </div>
  )
}
