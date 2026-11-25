"use client"

import { useState } from "react"
import {
  Button,
  ErrorText,
  Field,
  Input,
  Loading,
  Section,
  date,
  useAction,
  useLoad,
} from "@/components/dash"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { toast } from "@/components/ui/toast"
import {
  PUBLICATION_LABELS,
  coursesApi,
  type CourseDetails,
  type ExpiryStatus,
  type Visibility,
} from "./api"
import { ConfirmDialog, PublishControls } from "./publish-controls"

const VISIBILITY_CHOICES: {
  value: Visibility
  label: string
  hint: string
}[] = [
  {
    value: "public",
    label: "Public",
    hint: "Listed in search, categories and your profile.",
  },
  {
    value: "unlisted",
    label: "Unlisted",
    hint: "Anyone with the direct link can open it. Not shown in listings or search.",
  },
]

function ReviewCard({
  course,
  onChanged,
}: {
  course: CourseDetails
  onChanged: () => void
}) {
  const status = useLoad(
    () => coursesApi.visibilityStatus(course.id),
    [course.id, course.status, course.inReview, course.visibility]
  )
  const rejection = useLoad(
    () => coursesApi.rejection(course.id),
    [course.id, course.status, course.inReview]
  )
  const withdraw = useAction()
  const [confirmWithdraw, setConfirmWithdraw] = useState(false)

  const doWithdraw = async () => {
    const res = await withdraw.run(() => coursesApi.withdrawReview(course.id))
    setConfirmWithdraw(false)
    if (!res) return
    toast.add({ title: "Review withdrawn", description: res.message })
    onChanged()
  }

  const s = status.data
  const rejected = rejection.data?.rejection ?? s?.publicRequestRejection

  return (
    <Section title="Status and review">
      {status.loading && !s ? <Loading /> : null}
      <ErrorText>{status.error ?? rejection.error}</ErrorText>
      {s && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span>Status:</span>
          <Badge variant={s.live ? "default" : "outline"}>
            {PUBLICATION_LABELS[s.publicationStatus]}
          </Badge>
          <span className="text-muted-foreground">
            Published {date(course.publishedAt)}
          </span>
        </div>
      )}
      {rejected && (
        <Alert variant="destructive">
          <AlertTitle>Review rejected {date(rejected.rejectedAt)}</AlertTitle>
          <AlertDescription>
            {rejected.reason || "No reason was given."} Fix the course and
            publish again.
          </AlertDescription>
        </Alert>
      )}
      <PublishControls course={course} onChanged={onChanged} />
      {(s?.inReview ?? course.inReview) && (
        <div>
          <Button
            size="sm"
            variant="outline"
            disabled={withdraw.busy}
            onClick={() => setConfirmWithdraw(true)}
          >
            Withdraw from review
          </Button>
        </div>
      )}
      <ErrorText>{withdraw.error}</ErrorText>
      <p className="text-xs text-muted-foreground">
        Publishing needs a description, a cover image or intro video, and at
        least one video lesson.
      </p>
      <ConfirmDialog
        open={confirmWithdraw}
        title="Withdraw from review?"
        description="The review request is cancelled. A draft stays a draft and a live unlisted course stays unlisted. You can submit again later."
        confirmLabel="Withdraw"
        busy={withdraw.busy}
        onConfirm={doWithdraw}
        onOpenChange={setConfirmWithdraw}
      />
    </Section>
  )
}

function VisibilityCard({
  course,
  onChanged,
}: {
  course: CourseDetails
  onChanged: () => void
}) {
  const action = useAction()
  const [value, setValue] = useState<Visibility>(course.visibility)

  const save = async () => {
    const res = await action.run(() =>
      coursesApi.setVisibility(course.id, value)
    )
    if (!res) return
    toast.add({ title: res.title, description: res.message })
    onChanged()
  }

  return (
    <Section title="Visibility">
      <RadioGroup
        value={value}
        onValueChange={(v) => setValue(v as Visibility)}
      >
        {VISIBILITY_CHOICES.map((c) => (
          <div key={c.value} className="flex items-start gap-3">
            <RadioGroupItem
              id={`visibility-${c.value}`}
              value={c.value}
              className="mt-0.5"
            />
            <Label
              htmlFor={`visibility-${c.value}`}
              className="flex flex-col items-start gap-0.5"
            >
              <span>{c.label}</span>
              <span className="text-xs font-normal text-muted-foreground">
                {c.hint}
              </span>
            </Label>
          </div>
        ))}
      </RadioGroup>
      <ErrorText>{action.error}</ErrorText>
      <div>
        <Button
          size="sm"
          disabled={action.busy || value === course.visibility}
          onClick={save}
        >
          Save visibility
        </Button>
      </div>
    </Section>
  )
}

function ExpiryCard({ course }: { course: CourseDetails }) {
  const status = useLoad(() => coursesApi.expiryStatus(course.id), [course.id])
  const action = useAction()
  const [day, setDay] = useState<string | null>(null)

  const apply = async (fn: () => Promise<ExpiryStatus>, title: string) => {
    const res = await action.run(fn)
    if (!res) return
    status.setData(res)
    setDay(null)
    toast.add({ title })
  }

  const s = status.data
  const value = day ?? s?.expiryDay ?? ""

  return (
    <Section title="Expiry">
      {status.loading && !s ? <Loading /> : null}
      <ErrorText>{status.error}</ErrorText>
      {s && (
        <>
          <p className="text-sm">
            {s.expired
              ? `Expired and unlisted on ${date(s.expiredAt)}. Buyers keep access.`
              : s.expiryDay
                ? `On sale until the end of ${s.expiryDay} (IST).`
                : "No expiry set."}
          </p>
          <Field
            label="Last day on sale"
            hint="The course is unlisted automatically after this date."
          >
            <Input
              type="date"
              value={value}
              onChange={(e) => setDay(e.target.value)}
            />
          </Field>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              disabled={action.busy || !value || value === s.expiryDay}
              onClick={() =>
                apply(
                  () => coursesApi.setExpiry(course.id, value),
                  "Expiry saved"
                )
              }
            >
              Save expiry
            </Button>
            {s.expiryDay && (
              <Button
                size="sm"
                variant="outline"
                disabled={action.busy}
                onClick={() =>
                  apply(
                    () => coursesApi.setExpiry(course.id, null),
                    "Expiry removed"
                  )
                }
              >
                Remove expiry
              </Button>
            )}
            {s.canRelist && (
              <Button
                size="sm"
                variant="outline"
                disabled={action.busy}
                onClick={() =>
                  apply(() => coursesApi.relist(course.id), "Course relisted")
                }
              >
                Relist as {s.relistVisibility}
              </Button>
            )}
          </div>
        </>
      )}
      <ErrorText>{action.error}</ErrorText>
    </Section>
  )
}

export function PublishingPanel({
  course,
  onChanged,
}: {
  course: CourseDetails
  onChanged: () => void
}) {
  return (
    <div className="flex flex-col">
      <ReviewCard course={course} onChanged={onChanged} />
      <VisibilityCard
        key={course.visibility}
        course={course}
        onChanged={onChanged}
      />
      <ExpiryCard course={course} />
    </div>
  )
}
