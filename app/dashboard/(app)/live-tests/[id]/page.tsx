"use client"

import { useParams, useRouter } from "next/navigation"
import { useState } from "react"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Button,
  Checkbox,
  ConfirmButton,
  ErrorText,
  Field,
  FileInput,
  Input,
  LinkButton,
  Loading,
  PageTitle,
  Section,
  Table,
  Textarea,
  date,
  money,
  useAction,
  useLoad,
} from "@/components/dash"
import { qs, teacherApi } from "@/lib/client"
import {
  ContentPanels,
  changedFields,
  fromLocalInput,
  notify,
  numOrNull,
  splitList,
  toLocalInput,
} from "../_shared/content"
import { DuplicateLiveTestDialog } from "../_shared/duplicate-dialog"

type PrizeTier = { rankFrom: number; rankTo: number; amountPerRank: number }

type Details = {
  id: number
  mockTestId: number
  title: string
  description: string | null
  visibility: string
  isActive: boolean
  inReview: boolean
  price: string | number
  discountPrice: string | number | null
  isFree: boolean
  startTime: string | null
  endTime: string
  registrationDeadline: string | null
  maxSeats: number
  enrolledCount: number
  thumbnailUrl: string | null
  thumbnailFileId: string | null
  hasPrizes: boolean
  prizeTiers: PrizeTier[] | null
  totalPrizePool: string | number
  mockTest: {
    language: string | null
    languages: string[] | null
    slug: string
  } | null
  mockTestItem: {
    id: number
    durationMinutes: number | null
    calculatorEnabled: boolean | null
    subjectWiseTiming: boolean | null
    questionWiseTiming: boolean | null
  } | null
  subjects: { id: number; actualQuestionCount: number }[]
  exams: { examName: string }[]
}

type Analytics = {
  enrolledCount: number
  completedCount: number
  averageScore: number
  topScorers: { studentName: string; score: number; timeTaken: number }[]
}

type Form = {
  title: string
  description: string
  examNames: string
  languages: string
  price: string
  discountPrice: string
  isFree: boolean
  startTime: string
  endTime: string
  registrationDeadline: string
  maxSeats: string
  durationMinutes: string
  calculatorEnabled: boolean
  subjectWiseTiming: boolean
  questionWiseTiming: boolean
  hasPrizes: boolean
  prizeTiers: PrizeTier[]
  thumbnailUrl: string
  thumbnailFileId: string
}

function toForm(d: Details): Form {
  return {
    title: d.title,
    description: d.description ?? "",
    examNames: (d.exams ?? []).map((e) => e.examName).join(", "),
    languages: (d.mockTest?.languages?.length
      ? d.mockTest.languages
      : d.mockTest?.language
        ? [d.mockTest.language]
        : []
    ).join(", "),
    price: String(Number(d.price)),
    discountPrice:
      d.discountPrice === null || d.discountPrice === undefined
        ? ""
        : String(Number(d.discountPrice)),
    isFree: d.isFree,
    startTime: toLocalInput(d.startTime),
    endTime: toLocalInput(d.endTime),
    registrationDeadline: toLocalInput(d.registrationDeadline),
    maxSeats: String(d.maxSeats),
    durationMinutes: String(d.mockTestItem?.durationMinutes ?? 0),
    calculatorEnabled: !!d.mockTestItem?.calculatorEnabled,
    subjectWiseTiming: !!d.mockTestItem?.subjectWiseTiming,
    questionWiseTiming: !!d.mockTestItem?.questionWiseTiming,
    hasPrizes: d.hasPrizes,
    prizeTiers: Array.isArray(d.prizeTiers) ? d.prizeTiers : [],
    thumbnailUrl: d.thumbnailUrl ?? "",
    thumbnailFileId: d.thumbnailFileId ?? "",
  }
}

function toPayload(f: Form) {
  return {
    title: f.title,
    description: f.description || null,
    examNames: splitList(f.examNames),
    languages: splitList(f.languages),
    price: f.isFree ? 0 : Number(f.price),
    discountPrice: f.isFree ? null : numOrNull(f.discountPrice),
    isFree: f.isFree,
    startTime: fromLocalInput(f.startTime),
    endTime: fromLocalInput(f.endTime) ?? undefined,
    registrationDeadline: fromLocalInput(f.registrationDeadline),
    maxSeats: Number(f.maxSeats),
    durationMinutes: Number(f.durationMinutes),
    calculatorEnabled: f.calculatorEnabled,
    subjectWiseTiming: f.subjectWiseTiming,
    questionWiseTiming: f.questionWiseTiming,
    hasPrizes: f.hasPrizes,
    prizeTiers: f.hasPrizes ? f.prizeTiers : [],
    thumbnailUrl: f.thumbnailUrl || null,
    thumbnailFileId: f.thumbnailFileId || null,
  }
}

export default function LiveTestDetailPage() {
  const { id } = useParams<{ id: string }>()
  const liveTestId = Number(id)
  const router = useRouter()
  const [duplicating, setDuplicating] = useState(false)
  const act = useAction()

  const details = useLoad(
    () => teacherApi<Details>("teacher/live-test/details" + qs({ liveTestId })),
    [liveTestId]
  )

  const d = details.data
  const questionCount =
    d?.subjects?.reduce((n, s) => n + (s.actualQuestionCount ?? 0), 0) ?? 0

  const publish = async () => {
    const res = await act.run(() =>
      teacherApi<{ message: string; published: boolean }>(
        "teacher/live-test/publish",
        { liveTestId }
      )
    )
    if (res) {
      notify(res.published ? "Published" : "Submitted for review", res.message)
      details.reload()
    }
  }

  const unpublish = async () => {
    const res = await act.run(() =>
      teacherApi<{ message: string }>("teacher/live-tests/unpublish", {
        id: liveTestId,
      })
    )
    if (res) {
      notify("Unpublished", res.message)
      details.reload()
    }
  }

  const remove = async () => {
    const res = await act.run(() =>
      teacherApi("teacher/live-tests/delete", { id: liveTestId })
    )
    if (res) {
      notify("Live test deleted")
      router.push("/dashboard/live-tests")
    }
  }

  if (details.loading && !d) return <Loading />
  if (details.error && !d) return <ErrorText>{details.error}</ErrorText>
  if (!d) return null

  return (
    <>
      <PageTitle
        actions={
          <div className="flex flex-wrap gap-2">
            <LinkButton href="/dashboard/live-tests">Back</LinkButton>
            <LinkButton href={`/dashboard/tests/${d.mockTestId}`}>
              Edit questions
            </LinkButton>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDuplicating(true)}
            >
              Duplicate
            </Button>
            <ConfirmButton
              disabled={act.busy}
              message="Delete this live test?"
              onConfirm={remove}
            >
              Delete
            </ConfirmButton>
          </div>
        }
      >
        {d.title}
      </PageTitle>

      <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
        <Badge variant={d.isActive ? "default" : "outline"}>
          {d.isActive ? "Published" : "Not published"}
        </Badge>
        {d.inReview && <Badge variant="secondary">Pending review</Badge>}
        <Badge variant="outline">{questionCount} questions</Badge>
        <Badge variant="outline">
          {d.enrolledCount} / {d.maxSeats} registered
        </Badge>
        {d.hasPrizes && (
          <Badge variant="outline">Prize pool {money(d.totalPrizePool)}</Badge>
        )}
      </div>
      <ErrorText>{act.error}</ErrorText>

      <Tabs defaultValue="details">
        <TabsList>
          <TabsTrigger value="details">Details</TabsTrigger>
          <TabsTrigger value="publishing">Publishing</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
        </TabsList>
        <TabsContent value="details" className="pt-2">
          <DetailsForm key={JSON.stringify(d)} d={d} onSaved={details.reload} />
        </TabsContent>
        <TabsContent value="publishing" className="pt-2">
          <Section title="Publish">
            <p className="text-sm text-muted-foreground">
              A live test needs at least one question before it can be
              published. Once live, the schedule, price, seats and prizes are
              locked.
            </p>
            {questionCount === 0 && (
              <ErrorText>
                Add questions first from the Edit questions page.
              </ErrorText>
            )}
            <div className="flex flex-wrap gap-2">
              {!d.isActive && !d.inReview && (
                <Button
                  disabled={act.busy || questionCount === 0}
                  onClick={publish}
                >
                  Publish
                </Button>
              )}
              {d.isActive && (
                <Button
                  variant="outline"
                  disabled={act.busy}
                  onClick={unpublish}
                >
                  Unpublish
                </Button>
              )}
            </div>
          </Section>
          <ContentPanels
            contentType="live_test"
            contentId={liveTestId}
            onChange={details.reload}
          />
        </TabsContent>
        <TabsContent value="analytics" className="pt-2">
          <AnalyticsPanel liveTestId={liveTestId} />
        </TabsContent>
      </Tabs>

      <DuplicateLiveTestDialog
        test={duplicating ? d : null}
        onClose={() => setDuplicating(false)}
      />
    </>
  )
}

function DetailsForm({ d, onSaved }: { d: Details; onSaved: () => void }) {
  const [base] = useState(() => toForm(d))
  const [f, setF] = useState<Form>(base)
  const act = useAction()
  const set = <K extends keyof Form>(k: K, v: Form[K]) =>
    setF((p) => ({ ...p, [k]: v }))

  const timed = f.subjectWiseTiming || f.questionWiseTiming

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    const changes = changedFields(toPayload(f), toPayload(base))
    if (!Object.keys(changes).length) {
      notify("Nothing to save")
      return
    }
    const res = await act.run(() =>
      teacherApi("teacher/live-tests/update", { id: d.id, ...changes })
    )
    if (res) {
      notify("Live test saved")
      onSaved()
    }
  }

  const setTier = (i: number, k: keyof PrizeTier, v: string) =>
    set(
      "prizeTiers",
      f.prizeTiers.map((t, j) => (j === i ? { ...t, [k]: Number(v) } : t))
    )

  return (
    <form onSubmit={save}>
      <Section title="Basics">
        <Field label="Title">
          <Input
            required
            minLength={3}
            maxLength={100}
            value={f.title}
            onChange={(e) => set("title", e.target.value)}
          />
        </Field>
        <Field label="Description">
          <Textarea
            value={f.description}
            maxLength={2000}
            onChange={(e) => set("description", e.target.value)}
          />
        </Field>
        <Field label="Exams" hint="Comma separated, up to 5, first is primary.">
          <Input
            value={f.examNames}
            onChange={(e) => set("examNames", e.target.value)}
          />
        </Field>
        <Field label="Languages" hint="Comma separated, e.g. English, Hindi.">
          <Input
            value={f.languages}
            onChange={(e) => set("languages", e.target.value)}
          />
        </Field>
        <Field label="Thumbnail">
          <div className="flex flex-col gap-2">
            {f.thumbnailUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={f.thumbnailUrl}
                alt="Thumbnail"
                className="h-24 w-auto self-start rounded-md border"
              />
            )}
            <FileInput
              folder="thumbnails/live-tests"
              accept="image/*"
              onUploaded={(file) =>
                setF((p) => ({
                  ...p,
                  thumbnailUrl: file.publicUrl,
                  thumbnailFileId: file.key,
                }))
              }
            />
            {f.thumbnailUrl && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="self-start"
                onClick={() =>
                  setF((p) => ({ ...p, thumbnailUrl: "", thumbnailFileId: "" }))
                }
              >
                Remove thumbnail
              </Button>
            )}
          </div>
        </Field>
      </Section>

      <Section title="Schedule and seats">
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Start time">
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
          <Field label="Registration deadline">
            <Input
              type="datetime-local"
              value={f.registrationDeadline}
              onChange={(e) => set("registrationDeadline", e.target.value)}
            />
          </Field>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Seats">
            <Input
              type="number"
              min={1}
              value={f.maxSeats}
              onChange={(e) => set("maxSeats", e.target.value)}
            />
          </Field>
          <Field
            label="Duration (minutes)"
            hint={timed ? "Set per subject or question instead." : undefined}
          >
            <Input
              type="number"
              min={0}
              disabled={timed}
              value={f.durationMinutes}
              onChange={(e) => set("durationMinutes", e.target.value)}
            />
          </Field>
        </div>
        <Checkbox
          label="Allow calculator"
          checked={f.calculatorEnabled}
          onCheckedChange={(v) => set("calculatorEnabled", v)}
        />
        <Checkbox
          label="Subject-wise timing"
          checked={f.subjectWiseTiming}
          onCheckedChange={(v) => set("subjectWiseTiming", v)}
        />
        <Checkbox
          label="Question-wise timing"
          checked={f.questionWiseTiming}
          onCheckedChange={(v) => set("questionWiseTiming", v)}
        />
      </Section>

      <Section title="Price">
        <Checkbox
          label="Free to join"
          checked={f.isFree}
          onCheckedChange={(v) => set("isFree", v)}
        />
        {!f.isFree && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Price (Rs)">
              <Input
                type="number"
                min={0}
                value={f.price}
                onChange={(e) => set("price", e.target.value)}
              />
            </Field>
            <Field label="Discounted price (Rs)" hint="Optional.">
              <Input
                type="number"
                min={0}
                value={f.discountPrice}
                onChange={(e) => set("discountPrice", e.target.value)}
              />
            </Field>
          </div>
        )}
      </Section>

      <Section title="Prizes">
        <div className="flex items-center gap-2">
          <Switch
            id="has-prizes"
            checked={f.hasPrizes}
            onCheckedChange={(v) => set("hasPrizes", v)}
          />
          <Label htmlFor="has-prizes">Award prizes to top ranks</Label>
        </div>
        {f.hasPrizes && (
          <div className="flex flex-col gap-2">
            <p className="text-sm text-muted-foreground">
              Paid tests fund prizes from enrolments. Free tests fund them from
              your wallet at publish time. Only the account owner can add prize
              money.
            </p>
            {f.prizeTiers.map((t, i) => (
              <div key={i} className="flex flex-wrap items-end gap-2">
                <Field label="From rank">
                  <Input
                    type="number"
                    min={1}
                    value={t.rankFrom}
                    onChange={(e) => setTier(i, "rankFrom", e.target.value)}
                  />
                </Field>
                <Field label="To rank">
                  <Input
                    type="number"
                    min={1}
                    value={t.rankTo}
                    onChange={(e) => setTier(i, "rankTo", e.target.value)}
                  />
                </Field>
                <Field label="Amount per rank (Rs)">
                  <Input
                    type="number"
                    min={0}
                    value={t.amountPerRank}
                    onChange={(e) =>
                      setTier(i, "amountPerRank", e.target.value)
                    }
                  />
                </Field>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    set(
                      "prizeTiers",
                      f.prizeTiers.filter((_, j) => j !== i)
                    )
                  }
                >
                  Remove
                </Button>
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="self-start"
              onClick={() => {
                const last = f.prizeTiers[f.prizeTiers.length - 1]
                const next = last ? last.rankTo + 1 : 1
                set("prizeTiers", [
                  ...f.prizeTiers,
                  { rankFrom: next, rankTo: next, amountPerRank: 0 },
                ])
              }}
            >
              Add prize tier
            </Button>
          </div>
        )}
      </Section>

      <ErrorText>{act.error}</ErrorText>
      <Button type="submit" disabled={act.busy}>
        {act.busy ? "Saving..." : "Save changes"}
      </Button>
    </form>
  )
}

function AnalyticsPanel({ liveTestId }: { liveTestId: number }) {
  const a = useLoad(
    () =>
      teacherApi<Analytics>(
        "teacher/live-tests/analytics" + qs({ liveTestId })
      ),
    [liveTestId]
  )
  return (
    <Section title="Analytics">
      {a.loading && <Loading />}
      <ErrorText>{a.error}</ErrorText>
      {a.data && (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat label="Registered" value={a.data.enrolledCount} />
            <Stat label="Completed" value={a.data.completedCount} />
            <Stat
              label="Average score"
              value={Number(a.data.averageScore ?? 0).toFixed(1)}
            />
          </div>
          <h3 className="mt-2 font-medium">Top scorers</h3>
          <Table
            rows={a.data.topScorers}
            rowKey={(r) => `${r.studentName}-${r.score}-${r.timeTaken}`}
            empty="No attempts yet."
            columns={[
              { label: "Student", render: (r) => r.studentName },
              { label: "Score", render: (r) => r.score },
              { label: "Time (min)", render: (r) => r.timeTaken },
            ]}
          />
          <p className="text-xs text-muted-foreground">
            Updated {date(new Date())}
          </p>
        </>
      )}
    </Section>
  )
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <Card size="sm">
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle className="text-xl">{value}</CardTitle>
      </CardHeader>
    </Card>
  )
}
