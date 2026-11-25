"use client"

import { useState } from "react"
import { Button, ErrorText, useAction } from "@/components/dash"
import { Badge } from "@/components/ui/badge"
import { toast } from "@/components/ui/toast"
import { teacherApi } from "@/lib/client"
import type { TeacherTest } from "../_lib/api"

export function StatusBadge({ test }: { test: TeacherTest }) {
  if (test.isPublished) {
    if (test.visibility === "unlisted")
      return (
        <Badge variant="secondary">
          {test.inReview ? "Unlisted, public pending" : "Unlisted"}
        </Badge>
      )
    return <Badge>Published</Badge>
  }
  if (test.inReview) return <Badge variant="outline">Pending review</Badge>
  if (test.rejection) return <Badge variant="destructive">Rejected</Badge>
  return <Badge variant="outline">Draft</Badge>
}

// Publish, unpublish and withdraw-from-review for one test series.
export function PublishControls({
  test,
  onChanged,
}: {
  test: TeacherTest
  onChanged: () => void
}) {
  const { busy, error, run, setError } = useAction()
  const [needsBundleConfirm, setNeedsBundleConfirm] = useState(false)

  const publish = () =>
    run(async () => {
      const res = await teacherApi<{ message: string; published: boolean }>(
        "teacher/tests/publish",
        { testId: test.id }
      )
      toast.add({
        title: res.published ? "Published" : "Sent for review",
        description: res.message,
      })
      onChanged()
    })

  const unpublish = async (confirmBundleUnpublish: boolean) => {
    setNeedsBundleConfirm(false)
    const res = await run(() =>
      teacherApi<{ unpublishedBundles: { title?: string }[] }>(
        "teacher/tests/unpublish",
        { testId: test.id, confirmBundleUnpublish }
      )
    )
    if (res) {
      toast.add({
        title: "Unpublished",
        description: res.unpublishedBundles?.length
          ? `${res.unpublishedBundles.length} bundle(s) were unpublished too.`
          : undefined,
      })
      onChanged()
    } else if (!confirmBundleUnpublish) {
      setNeedsBundleConfirm(true)
    }
  }

  const withdraw = () =>
    run(async () => {
      const res = await teacherApi<{ message: string }>(
        "teacher/content-reviews/withdraw",
        { contentType: "mock_test", contentId: test.id }
      )
      toast.add({ title: "Review withdrawn", description: res.message })
      onChanged()
    })

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        {test.isPublished ? (
          <Button
            size="sm"
            variant="outline"
            disabled={busy}
            onClick={() => unpublish(false)}
          >
            Unpublish
          </Button>
        ) : (
          !test.inReview && (
            <Button size="sm" disabled={busy} onClick={publish}>
              Publish
            </Button>
          )
        )}
        {test.inReview && (
          <Button
            size="sm"
            variant="outline"
            disabled={busy}
            onClick={withdraw}
          >
            Withdraw review
          </Button>
        )}
        {needsBundleConfirm && error && (
          <Button
            size="sm"
            variant="destructive"
            disabled={busy}
            onClick={() => {
              setError(null)
              unpublish(true)
            }}
          >
            Unpublish with its bundles
          </Button>
        )}
      </div>
      <ErrorText>{error}</ErrorText>
    </div>
  )
}
