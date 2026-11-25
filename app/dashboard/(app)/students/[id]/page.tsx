"use client"

import { useParams } from "next/navigation"
import { useState } from "react"
import { qs, teacherApi } from "@/lib/client"
import {
  Button,
  date,
  ErrorText,
  LinkButton,
  Loading,
  PageTitle,
  Section,
  Select,
  Table,
  useLoad,
} from "@/components/dash"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  KIND_LABEL,
  pct,
  PercentBar,
  StatusBadge,
} from "../../sales/_components/kit"
import { SponsorDialog, useCatalog } from "../_components/shared"

type Marks = { gained: number; lost: number; net: number }

type StudentPerf = {
  student: { id: number; name: string; avatarUrl: string | null }
  papers: {
    itemId: number
    paperTitle: string
    seriesTitle: string
    inTrash: boolean
    removed: boolean
    attempts: number
    finished: number
    firstScore: number | null
    bestScore: number | null
    latestScore: number | null
    timeTakenMinutes: number | null
    rank: number | null
    rankedOf: number | null
    lastAttemptAt: string | null
    bestAttemptId: number | null
    bestMarks: Marks | null
    maxMarks: number | null
  }[]
  liveTests: {
    liveTestId: number
    title: string
    status: string
    rank: number | null
    rankedOf: number
    score: number | null
    timeTakenMinutes: number | null
    itemId: number | null
    attemptId: number | null
    marks: Marks | null
    maxMarks: number | null
    endTime: string
  }[]
  courses: {
    courseId: number
    title: string
    enrolledAt: string | null
    lessonsDone: number
    lessonsTotal: number
    progress: number
    status: string
    lastLessonAt: string | null
  }[]
  notes: {
    productId: number
    title: string
    boughtAt: string | null
    pagesRead: number
    pagesTotal: number
    progress: number
    status: string
    lastOpenedAt: string | null
  }[]
  enrolments: { kind: string; title: string; enrolledAt: string | null }[]
}

type Attempt = {
  attemptId: number
  number: number
  startedAt: string | null
  completedAt: string | null
  score: number | null
  timeTakenMinutes: number | null
  isBest: boolean
}

type Transcript = {
  paper: { title: string; seriesTitle: string; maxMarks: number }
  attempts: Attempt[]
  attempt: Attempt & {
    finished: boolean
    counts: { correct: number; wrong: number; partial: number; skipped: number }
    marks: Marks
  }
  subjects: {
    name: string
    total: number
    correct: number
    wrong: number
    skipped: number
    net: number
    maxMarks: number
  }[]
  questions: {
    number: number
    questionId: number
    subjectName: string | null
    questionText: string
    optionA: string | null
    optionB: string | null
    optionC: string | null
    optionD: string | null
    optionE: string | null
    status: "correct" | "wrong" | "partial" | "skipped"
    marksObtained: number
    correctOption: string | null
    selectedOption: string | null
    correctOptions: string[] | null
    selectedOptions: string[] | null
    correctNumericalAnswer: number | null
    studentNumericalAnswer: number | null
    explanation: string | null
  }[]
}

type Enrolment = {
  studentId: number
  studentEmail: string | null
  studentMobile: string | null
}

type Certs = {
  certificates: {
    id: number
    certificateNumber: string
    certificateType: string
    studentId: number
    itemName: string
    issuedAt: string
    scorePercentage: string | null
    pdfUrl: string | null
  }[]
}

const stripHtml = (s: string | null) =>
  (s ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim()

const answerText = (
  one: string | null,
  many: string[] | null,
  num: number | null
) =>
  many?.length ? many.join(", ") : (one ?? (num !== null ? String(num) : "-"))

function AttemptDialog({
  studentId,
  target,
  onClose,
}: {
  studentId: number
  target: { itemId: number; attemptId?: number } | null
  onClose: () => void
}) {
  const [attemptId, setAttemptId] = useState<number | undefined>()
  const [forItem, setForItem] = useState<number | null>(null)
  if (target && target.itemId !== forItem) {
    setForItem(target.itemId)
    setAttemptId(target.attemptId)
  }
  const { data, error, loading } = useLoad<Transcript | null>(
    () =>
      target
        ? teacherApi<Transcript>(
            "teacher/performance/attempt" +
              qs({ studentId, itemId: target.itemId, attemptId })
          )
        : Promise.resolve(null),
    [studentId, target?.itemId, attemptId]
  )
  return (
    <Dialog open={!!target} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>
            {data
              ? `${data.paper.seriesTitle} - ${data.paper.title}`
              : "Attempt"}
          </DialogTitle>
          {data && (
            <DialogDescription>
              Score {pct(data.attempt.score)}, marks {data.attempt.marks.net} /{" "}
              {data.paper.maxMarks} (gained {data.attempt.marks.gained}, lost{" "}
              {data.attempt.marks.lost})
            </DialogDescription>
          )}
        </DialogHeader>
        <ErrorText>{error}</ErrorText>
        {loading && <Loading />}
        {data && !loading && (
          <div className="flex flex-col gap-4">
            {data.attempts.length > 1 && (
              <Select
                aria-label="Attempt"
                value={data.attempt.attemptId}
                onChange={(e) => setAttemptId(Number(e.target.value))}
                options={data.attempts.map((a) => ({
                  value: a.attemptId,
                  label: `Attempt ${a.number}${a.isBest ? " (best)" : ""} - ${pct(a.score)} - ${date(a.completedAt ?? a.startedAt)}`,
                }))}
              />
            )}
            <p className="text-sm">
              Correct {data.attempt.counts.correct}, wrong{" "}
              {data.attempt.counts.wrong}, partial {data.attempt.counts.partial}
              , skipped {data.attempt.counts.skipped}
              {!data.attempt.finished && " (not submitted)"}
            </p>
            <Table
              rows={data.subjects}
              rowKey={(s) => s.name}
              columns={[
                { label: "Subject", render: (s) => s.name },
                { label: "Questions", render: (s) => s.total },
                { label: "Correct", render: (s) => s.correct },
                { label: "Wrong", render: (s) => s.wrong },
                { label: "Skipped", render: (s) => s.skipped },
                { label: "Marks", render: (s) => `${s.net} / ${s.maxMarks}` },
              ]}
            />
            <Table
              rows={data.questions}
              rowKey={(q) => q.questionId}
              columns={[
                { label: "#", render: (q) => q.number },
                {
                  label: "Question",
                  render: (q) => (
                    <div className="flex max-w-md flex-col gap-1">
                      <span>{stripHtml(q.questionText)}</span>
                      {(["A", "B", "C", "D", "E"] as const).map((k) => {
                        const v = q[`option${k}`]
                        return v ? (
                          <span
                            key={k}
                            className="text-xs text-muted-foreground"
                          >
                            {k}. {stripHtml(v)}
                          </span>
                        ) : null
                      })}
                    </div>
                  ),
                },
                {
                  label: "Answer",
                  render: (q) =>
                    answerText(
                      q.selectedOption,
                      q.selectedOptions,
                      q.studentNumericalAnswer
                    ),
                },
                {
                  label: "Correct",
                  render: (q) =>
                    answerText(
                      q.correctOption,
                      q.correctOptions,
                      q.correctNumericalAnswer
                    ),
                },
                {
                  label: "Result",
                  render: (q) => (
                    <StatusBadge
                      status={
                        q.status === "correct"
                          ? "completed"
                          : q.status === "wrong"
                            ? "failed"
                            : q.status
                      }
                    />
                  ),
                },
                { label: "Marks", render: (q) => q.marksObtained },
              ]}
            />
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

export default function StudentDetailPage() {
  const params = useParams<{ id: string }>()
  const studentId = Number(params.id)
  const perf = useLoad(
    () =>
      teacherApi<StudentPerf>(
        "teacher/performance/student" + qs({ studentId })
      ),
    [studentId]
  )
  const contact = useLoad(
    () =>
      teacherApi<Enrolment[]>("teacher/students/list").then(
        (rows) => rows.find((r) => r.studentId === studentId) ?? null
      ),
    [studentId]
  )
  const certs = useLoad(
    () =>
      teacherApi<Certs>(
        "teacher/certificates/issued" + qs({ page: 1, limit: 100 })
      ).then((c) => c.certificates.filter((x) => x.studentId === studentId)),
    [studentId]
  )
  const catalog = useCatalog()
  const [sponsorOpen, setSponsorOpen] = useState(false)
  const [attempt, setAttempt] = useState<{
    itemId: number
    attemptId?: number
  } | null>(null)
  const d = perf.data
  const identifier =
    contact.data?.studentEmail || contact.data?.studentMobile || ""

  return (
    <div>
      <PageTitle
        actions={
          <>
            <LinkButton href="/dashboard/students">All students</LinkButton>
            <Button onClick={() => setSponsorOpen(true)}>
              Sponsor into an item
            </Button>
          </>
        }
      >
        {d?.student.name ?? "Student"}
      </PageTitle>
      {identifier && (
        <p className="mb-4 text-sm text-muted-foreground">
          {[contact.data?.studentEmail, contact.data?.studentMobile]
            .filter(Boolean)
            .join(", ")}
        </p>
      )}
      <ErrorText>{perf.error}</ErrorText>
      {perf.loading && !d && <Loading />}
      {d && (
        <Tabs defaultValue="papers">
          <TabsList className="flex-wrap">
            <TabsTrigger value="papers">
              Test papers ({d.papers.length})
            </TabsTrigger>
            <TabsTrigger value="live">
              Live tests ({d.liveTests.length})
            </TabsTrigger>
            <TabsTrigger value="courses">
              Courses ({d.courses.length})
            </TabsTrigger>
            <TabsTrigger value="notes">
              Study notes ({d.notes.length})
            </TabsTrigger>
            <TabsTrigger value="enrolments">Enrolments</TabsTrigger>
            <TabsTrigger value="certificates">Certificates</TabsTrigger>
          </TabsList>
          <TabsContent value="papers" className="pt-4">
            <Section>
              <Table
                rows={d.papers}
                rowKey={(r) => r.itemId}
                empty="No papers attempted."
                columns={[
                  {
                    label: "Paper",
                    render: (r) => (
                      <div className="flex flex-col gap-1">
                        <span className="font-medium">{r.paperTitle}</span>
                        <span className="text-xs text-muted-foreground">
                          {r.seriesTitle}
                        </span>
                        {(r.inTrash || r.removed) && (
                          <Badge variant="secondary">
                            {r.inTrash ? "In trash" : "Removed"}
                          </Badge>
                        )}
                      </div>
                    ),
                  },
                  {
                    label: "Attempts",
                    render: (r) => `${r.finished} / ${r.attempts}`,
                  },
                  { label: "First", render: (r) => pct(r.firstScore) },
                  { label: "Best", render: (r) => pct(r.bestScore) },
                  { label: "Latest", render: (r) => pct(r.latestScore) },
                  {
                    label: "Best marks",
                    render: (r) =>
                      r.bestMarks
                        ? `${r.bestMarks.net} / ${r.maxMarks ?? "-"}`
                        : "-",
                  },
                  {
                    label: "Rank",
                    render: (r) =>
                      r.rank ? `${r.rank} of ${r.rankedOf}` : "-",
                  },
                  { label: "Last", render: (r) => date(r.lastAttemptAt) },
                  {
                    label: "",
                    render: (r) => (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          setAttempt({
                            itemId: r.itemId,
                            attemptId: r.bestAttemptId ?? undefined,
                          })
                        }
                      >
                        Answers
                      </Button>
                    ),
                  },
                ]}
              />
            </Section>
          </TabsContent>
          <TabsContent value="live" className="pt-4">
            <Section>
              <Table
                rows={d.liveTests}
                rowKey={(r) => r.liveTestId}
                empty="No live tests."
                columns={[
                  { label: "Live test", render: (r) => r.title },
                  {
                    label: "Status",
                    render: (r) => <StatusBadge status={r.status} />,
                  },
                  { label: "Score", render: (r) => pct(r.score) },
                  {
                    label: "Marks",
                    render: (r) =>
                      r.marks ? `${r.marks.net} / ${r.maxMarks ?? "-"}` : "-",
                  },
                  {
                    label: "Rank",
                    render: (r) =>
                      r.rank ? `${r.rank} of ${r.rankedOf}` : "-",
                  },
                  {
                    label: "Time",
                    render: (r) =>
                      r.timeTakenMinutes === null
                        ? "-"
                        : `${Math.round(r.timeTakenMinutes)} min`,
                  },
                  {
                    label: "",
                    render: (r) =>
                      r.itemId ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            setAttempt({
                              itemId: r.itemId as number,
                              attemptId: r.attemptId ?? undefined,
                            })
                          }
                        >
                          Answers
                        </Button>
                      ) : null,
                  },
                ]}
              />
            </Section>
          </TabsContent>
          <TabsContent value="courses" className="pt-4">
            <Section>
              <Table
                rows={d.courses}
                rowKey={(r) => r.courseId}
                empty="No courses."
                columns={[
                  { label: "Course", render: (r) => r.title },
                  { label: "Enrolled", render: (r) => date(r.enrolledAt) },
                  {
                    label: "Lessons",
                    render: (r) => `${r.lessonsDone} / ${r.lessonsTotal}`,
                  },
                  {
                    label: "Progress",
                    render: (r) => <PercentBar value={r.progress} />,
                  },
                  {
                    label: "Status",
                    render: (r) => <StatusBadge status={r.status} />,
                  },
                  { label: "Last lesson", render: (r) => date(r.lastLessonAt) },
                ]}
              />
            </Section>
          </TabsContent>
          <TabsContent value="notes" className="pt-4">
            <Section>
              <Table
                rows={d.notes}
                rowKey={(r) => r.productId}
                empty="No study notes."
                columns={[
                  { label: "Study notes", render: (r) => r.title },
                  { label: "Bought", render: (r) => date(r.boughtAt) },
                  {
                    label: "Pages",
                    render: (r) => `${r.pagesRead} / ${r.pagesTotal}`,
                  },
                  {
                    label: "Progress",
                    render: (r) => <PercentBar value={r.progress} />,
                  },
                  {
                    label: "Status",
                    render: (r) => <StatusBadge status={r.status} />,
                  },
                  { label: "Last opened", render: (r) => date(r.lastOpenedAt) },
                ]}
              />
            </Section>
          </TabsContent>
          <TabsContent value="enrolments" className="pt-4">
            <Section>
              <Table
                rows={d.enrolments.map((e, i) => ({ ...e, i }))}
                rowKey={(r) => r.i}
                empty="No enrolments."
                columns={[
                  {
                    label: "Type",
                    render: (r) => KIND_LABEL[r.kind] ?? r.kind,
                  },
                  { label: "Title", render: (r) => r.title },
                  { label: "Enrolled", render: (r) => date(r.enrolledAt) },
                ]}
              />
            </Section>
          </TabsContent>
          <TabsContent value="certificates" className="pt-4">
            <Section>
              <ErrorText>{certs.error}</ErrorText>
              {certs.loading && <Loading />}
              {certs.data && (
                <Table
                  rows={certs.data}
                  rowKey={(r) => r.id}
                  empty="No certificates among your 100 most recent."
                  columns={[
                    { label: "Number", render: (r) => r.certificateNumber },
                    { label: "For", render: (r) => r.itemName },
                    {
                      label: "Score",
                      render: (r) =>
                        r.scorePercentage
                          ? pct(Number(r.scorePercentage))
                          : "-",
                    },
                    { label: "Issued", render: (r) => date(r.issuedAt) },
                    {
                      label: "",
                      render: (r) =>
                        r.pdfUrl ? (
                          <LinkButton href={r.pdfUrl}>PDF</LinkButton>
                        ) : null,
                    },
                  ]}
                />
              )}
            </Section>
          </TabsContent>
        </Tabs>
      )}
      <AttemptDialog
        studentId={studentId}
        target={attempt}
        onClose={() => setAttempt(null)}
      />
      <SponsorDialog
        open={sponsorOpen}
        onOpenChange={setSponsorOpen}
        catalog={catalog.data}
        initialIdentifier={identifier}
      />
    </div>
  )
}
