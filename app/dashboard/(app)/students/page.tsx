"use client"

import Link from "next/link"
import { useState } from "react"
import { qs, teacherApi } from "@/lib/client"
import {
  Button,
  date,
  ErrorText,
  Input,
  LinkButton,
  Loading,
  money,
  PageTitle,
  Section,
  Select,
  Table,
  useLoad,
} from "@/components/dash"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  KIND_LABEL,
  Pager,
  pct,
  PercentBar,
  Stat,
  StatGrid,
  StatusBadge,
} from "../sales/_components/kit"
import { SponsorDialog, useCatalog, type Catalog } from "./_components/shared"

type PerfRow = {
  studentId: number
  name: string
  enrolments: number
  firstEnrolledAt: string | null
  papersStarted: number
  papersFinished: number
  averageScore: number | null
  bestScore: number | null
  courses: number
  lessonsDone: number
  courseProgress: number | null
  notes: number
  notePagesRead: number
  noteProgress: number | null
  lastActiveAt: string | null
}
type Perf = {
  scope: { kind: string; id: number; title: string } | null
  totals: {
    students: number
    testTakers: number
    papersFinished: number
    averageScore: number | null
    courseLearners: number
    averageProgress: number | null
    noteOwners: number
    noteReaders: number
    averageNoteProgress: number | null
  }
  students: PerfRow[]
}

type Leader = {
  series: {
    id: number
    title: string
    participants: number
    papers: { id: number; title: string; finished: number }[]
  }[]
  liveTests: { id: number; title: string; enrolled: number; endTime: string }[]
  board:
    | {
        kind: "paper" | "live"
        title: string
        maxMarks: number | null
        rows: {
          rank: number
          studentId: number
          name: string
          score: number
          marks: number | null
          timeTakenMinutes: number | null
          attempts: number | null
          completedAt: string | null
        }[]
      }
    | {
        kind: "series"
        title: string
        paperCount: number
        rows: {
          studentId: number
          name: string
          papersDone: number
          averageScore: number
          totalScore: number
          bestScore: number
          lastAt: string | null
        }[]
      }
    | null
}

type Enrolment = {
  studentId: number
  studentName: string
  studentEmail: string | null
  studentMobile: string | null
  contactsHidden: boolean
  itemId: number
  itemTitle: string
  itemType: string
  enrolledAt: string
  amountPaid: number
  enrollmentType: "paid" | "free"
  orderStatus: string | null
}

type CourseP = {
  courses: { id: number; title: string; enrolled: number; lessons: number }[]
  course: {
    id: number
    title: string
    lessons: number
    totals: {
      enrolled: number
      started: number
      completed: number
      averageProgress: number | null
    }
    rows: {
      studentId: number
      name: string
      enrolledAt: string | null
      lessonsDone: number
      lessonsTotal: number
      progress: number
      status: string
      lastLessonAt: string | null
    }[]
  } | null
}

type NoteP = {
  notes: { id: number; title: string; buyers: number; pages: number }[]
  note: {
    id: number
    title: string
    pages: number
    totals: {
      buyers: number
      opened: number
      finished: number
      averageProgress: number | null
    }
    rows: {
      studentId: number
      name: string
      boughtAt: string | null
      pagesRead: number
      pagesTotal: number
      progress: number
      status: string
      lastOpenedAt: string | null
    }[]
  } | null
}

type Sponsored = {
  sponsorship: { allowed: boolean; planBaseName: string }
  sponsoredEnrollments: {
    id: number
    studentName: string
    studentPhone: string
    contentTitle: string
    contentType: string
    itemPrice: number
    paymentMethod: string
    wasNewUser: boolean
    enrolledAt: string | null
    orderStatus: string | null
  }[]
}

type Certs = {
  certificates: {
    id: number
    certificateNumber: string
    certificateType: string
    studentId: number
    studentName: string
    itemName: string
    issuedAt: string
    scorePercentage: string | null
    pdfUrl: string | null
  }[]
  total: number
}

const SCOPE_PARAM: Record<string, string> = {
  series: "seriesId",
  live: "liveTestId",
  course: "courseId",
  note: "productId",
  bundle: "bundleId",
}

function RosterTab({
  catalog,
  live,
}: {
  catalog: Catalog | null
  live: Leader["liveTests"]
}) {
  const [scope, setScope] = useState("")
  const [search, setSearch] = useState("")
  const [kind, id] = scope.split(":")
  const { data, error, loading } = useLoad(
    () =>
      teacherApi<Perf>(
        "teacher/performance/students" +
          qs(kind ? { [SCOPE_PARAM[kind]]: id } : {})
      ),
    [scope]
  )
  const scopeOptions = [
    { value: "", label: "All my students" },
    ...(catalog?.test ?? []).map((t) => ({
      value: `series:${t.id}`,
      label: `Test series: ${t.title}`,
    })),
    ...live.map((t) => ({
      value: `live:${t.id}`,
      label: `Live test: ${t.title}`,
    })),
    ...(catalog?.course ?? []).map((t) => ({
      value: `course:${t.id}`,
      label: `Course: ${t.title}`,
    })),
    ...(catalog?.product ?? []).map((t) => ({
      value: `note:${t.id}`,
      label: `Study notes: ${t.title}`,
    })),
    ...(catalog?.bundle ?? []).map((t) => ({
      value: `bundle:${t.id}`,
      label: `Bundle: ${t.title}`,
    })),
  ]
  const q = search.trim().toLowerCase()
  const rows = (data?.students ?? []).filter(
    (s) => !q || s.name.toLowerCase().includes(q)
  )
  return (
    <>
      <Section>
        <div className="grid gap-2 md:grid-cols-2">
          <Select
            aria-label="Scope"
            value={scope}
            onChange={(e) => setScope(e.target.value)}
            options={scopeOptions}
          />
          <Input
            placeholder="Search by name"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <ErrorText>{error}</ErrorText>
        {loading && <Loading />}
        {data && (
          <StatGrid>
            <Stat label="Students" value={data.totals.students} />
            <Stat label="Test takers" value={data.totals.testTakers} />
            <Stat label="Papers finished" value={data.totals.papersFinished} />
            <Stat label="Average score" value={pct(data.totals.averageScore)} />
            <Stat label="Course learners" value={data.totals.courseLearners} />
            <Stat
              label="Average course progress"
              value={pct(data.totals.averageProgress)}
            />
            <Stat
              label="Note readers"
              value={`${data.totals.noteReaders} / ${data.totals.noteOwners}`}
            />
            <Stat
              label="Average note progress"
              value={pct(data.totals.averageNoteProgress)}
            />
          </StatGrid>
        )}
      </Section>
      {data && (
        <Section title={data.scope ? data.scope.title : "All students"}>
          <Table
            rows={rows}
            rowKey={(r) => r.studentId}
            empty="No students yet."
            columns={[
              {
                label: "Student",
                render: (r) => (
                  <Link
                    className="font-medium underline"
                    href={`/dashboard/students/${r.studentId}`}
                  >
                    {r.name}
                  </Link>
                ),
              },
              { label: "Enrolments", render: (r) => r.enrolments },
              {
                label: "Papers",
                render: (r) => `${r.papersFinished} / ${r.papersStarted}`,
              },
              { label: "Average", render: (r) => pct(r.averageScore) },
              { label: "Best", render: (r) => pct(r.bestScore) },
              {
                label: "Courses",
                render: (r) =>
                  r.courses ? <PercentBar value={r.courseProgress} /> : "-",
              },
              {
                label: "Notes",
                render: (r) =>
                  r.notes ? <PercentBar value={r.noteProgress} /> : "-",
              },
              { label: "Last active", render: (r) => date(r.lastActiveAt) },
            ]}
          />
        </Section>
      )}
    </>
  )
}

function EnrolmentsTab() {
  const { data, error, loading } = useLoad(() =>
    teacherApi<Enrolment[]>("teacher/students/list")
  )
  const [search, setSearch] = useState("")
  const [type, setType] = useState("")
  const q = search.trim().toLowerCase()
  const rows = (data ?? []).filter(
    (r) =>
      (!type || r.itemType === type) &&
      (!q ||
        r.studentName.toLowerCase().includes(q) ||
        r.itemTitle.toLowerCase().includes(q) ||
        (r.studentEmail ?? "").toLowerCase().includes(q) ||
        (r.studentMobile ?? "").includes(q))
  )
  const hidden = data?.some((r) => r.contactsHidden)
  return (
    <Section>
      <div className="grid gap-2 md:grid-cols-2">
        <Input
          placeholder="Search student, email, mobile or item"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Select
          aria-label="Type"
          value={type}
          onChange={(e) => setType(e.target.value)}
          options={[
            { value: "", label: "All types" },
            { value: "test", label: "Test series" },
            { value: "live_test", label: "Live tests" },
            { value: "course", label: "Courses" },
            { value: "product", label: "Study notes" },
            { value: "bundle", label: "Bundles" },
          ]}
        />
      </div>
      {hidden && (
        <Alert>
          <AlertDescription>
            Student contact details are hidden on your current plan.{" "}
            <Link className="underline" href="/dashboard/plan">
              See plans
            </Link>
          </AlertDescription>
        </Alert>
      )}
      <ErrorText>{error}</ErrorText>
      {loading && <Loading />}
      {data && (
        <>
          <p className="text-sm text-muted-foreground">
            {rows.length} enrolments
          </p>
          <Table
            rows={rows}
            rowKey={(r) =>
              `${r.studentId}-${r.itemType}-${r.itemId}-${r.enrolledAt}`
            }
            empty="No enrolments."
            columns={[
              {
                label: "Student",
                render: (r) => (
                  <div className="flex flex-col">
                    <Link
                      className="font-medium underline"
                      href={`/dashboard/students/${r.studentId}`}
                    >
                      {r.studentName}
                    </Link>
                    <span className="text-xs text-muted-foreground">
                      {[r.studentEmail, r.studentMobile]
                        .filter(Boolean)
                        .join(", ") || (r.contactsHidden ? "Hidden" : "-")}
                    </span>
                  </div>
                ),
              },
              {
                label: "Item",
                render: (r) => (
                  <div className="flex flex-col gap-1">
                    <span>{r.itemTitle}</span>
                    <Badge variant="outline">
                      {KIND_LABEL[r.itemType] ?? r.itemType}
                    </Badge>
                  </div>
                ),
              },
              { label: "Enrolled", render: (r) => date(r.enrolledAt) },
              {
                label: "Paid",
                render: (r) =>
                  r.enrollmentType === "free" ? (
                    <Badge variant="secondary">Free</Badge>
                  ) : (
                    money(r.amountPaid)
                  ),
              },
              {
                label: "Order",
                render: (r) => <StatusBadge status={r.orderStatus} />,
              },
            ]}
          />
        </>
      )}
    </Section>
  )
}

function CoursesTab() {
  const [courseId, setCourseId] = useState("")
  const { data, error, loading } = useLoad(
    () => teacherApi<CourseP>("teacher/performance/course" + qs({ courseId })),
    [courseId]
  )
  const c = data?.course
  return (
    <Section>
      <Select
        aria-label="Course"
        value={courseId || (c ? String(c.id) : "")}
        onChange={(e) => setCourseId(e.target.value)}
        options={[
          ...(data?.courses.length ? [] : [{ value: "", label: "No courses" }]),
          ...(data?.courses ?? []).map((o) => ({
            value: o.id,
            label: `${o.title} (${o.enrolled} enrolled, ${o.lessons} lessons)`,
          })),
        ]}
      />
      <ErrorText>{error}</ErrorText>
      {loading && <Loading />}
      {c && (
        <>
          <StatGrid>
            <Stat label="Enrolled" value={c.totals.enrolled} />
            <Stat label="Started" value={c.totals.started} />
            <Stat label="Completed" value={c.totals.completed} />
            <Stat
              label="Average progress"
              value={pct(c.totals.averageProgress)}
            />
          </StatGrid>
          <Table
            rows={c.rows}
            rowKey={(r) => r.studentId}
            empty="No students enrolled."
            columns={[
              {
                label: "Student",
                render: (r) => (
                  <Link
                    className="underline"
                    href={`/dashboard/students/${r.studentId}`}
                  >
                    {r.name}
                  </Link>
                ),
              },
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
        </>
      )}
    </Section>
  )
}

function NotesTab() {
  const [productId, setProductId] = useState("")
  const { data, error, loading } = useLoad(
    () => teacherApi<NoteP>("teacher/performance/note" + qs({ productId })),
    [productId]
  )
  const n = data?.note
  return (
    <Section>
      <Select
        aria-label="Study notes"
        value={productId || (n ? String(n.id) : "")}
        onChange={(e) => setProductId(e.target.value)}
        options={[
          ...(data?.notes.length
            ? []
            : [{ value: "", label: "No study notes" }]),
          ...(data?.notes ?? []).map((o) => ({
            value: o.id,
            label: `${o.title} (${o.buyers} buyers, ${o.pages} pages)`,
          })),
        ]}
      />
      <p className="text-xs text-muted-foreground">
        Pages read are counted in the web reader only.
      </p>
      <ErrorText>{error}</ErrorText>
      {loading && <Loading />}
      {n && (
        <>
          <StatGrid>
            <Stat label="Buyers" value={n.totals.buyers} />
            <Stat label="Opened" value={n.totals.opened} />
            <Stat label="Finished" value={n.totals.finished} />
            <Stat
              label="Average progress"
              value={pct(n.totals.averageProgress)}
            />
          </StatGrid>
          <Table
            rows={n.rows}
            rowKey={(r) => r.studentId}
            empty="No buyers yet."
            columns={[
              {
                label: "Student",
                render: (r) => (
                  <Link
                    className="underline"
                    href={`/dashboard/students/${r.studentId}`}
                  >
                    {r.name}
                  </Link>
                ),
              },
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
        </>
      )}
    </Section>
  )
}

function LeaderboardTab() {
  const [sel, setSel] = useState("")
  const [paper, setPaper] = useState("")
  const [kind, id] = sel.split(":")
  const params =
    kind === "series"
      ? { seriesId: id, itemId: paper }
      : kind === "live"
        ? { liveTestId: id }
        : {}
  const { data, error, loading } = useLoad(
    () => teacherApi<Leader>("teacher/performance/leaderboard" + qs(params)),
    [sel, paper]
  )
  const series = data?.series.find((s) => String(s.id) === id)
  const b = data?.board
  return (
    <Section>
      <div className="grid gap-2 md:grid-cols-2">
        <Select
          aria-label="Test"
          value={sel}
          onChange={(e) => {
            setSel(e.target.value)
            setPaper("")
          }}
          options={[
            { value: "", label: "Latest active" },
            ...(data?.series ?? []).map((s) => ({
              value: `series:${s.id}`,
              label: `Test series: ${s.title} (${s.participants})`,
            })),
            ...(data?.liveTests ?? []).map((t) => ({
              value: `live:${t.id}`,
              label: `Live test: ${t.title} (${t.enrolled})`,
            })),
          ]}
        />
        {series && (
          <Select
            aria-label="Paper"
            value={paper}
            onChange={(e) => setPaper(e.target.value)}
            options={[
              { value: "", label: "Whole series" },
              ...series.papers.map((p) => ({
                value: p.id,
                label: `${p.title} (${p.finished} finished)`,
              })),
            ]}
          />
        )}
      </div>
      <ErrorText>{error}</ErrorText>
      {loading && <Loading />}
      {data && !b && (
        <p className="text-sm text-muted-foreground">No attempts yet.</p>
      )}
      {b && <p className="font-medium">{b.title}</p>}
      {b && b.kind === "series" && (
        <Table
          rows={b.rows}
          rowKey={(r) => r.studentId}
          columns={[
            {
              label: "Student",
              render: (r) => (
                <Link
                  className="underline"
                  href={`/dashboard/students/${r.studentId}`}
                >
                  {r.name}
                </Link>
              ),
            },
            {
              label: "Papers done",
              render: (r) => `${r.papersDone} / ${b.paperCount}`,
            },
            { label: "Average", render: (r) => pct(r.averageScore) },
            { label: "Best", render: (r) => pct(r.bestScore) },
            { label: "Total", render: (r) => r.totalScore.toFixed(1) },
            { label: "Last", render: (r) => date(r.lastAt) },
          ]}
        />
      )}
      {b && b.kind !== "series" && (
        <Table
          rows={b.rows}
          rowKey={(r) => r.studentId}
          columns={[
            { label: "Rank", render: (r) => r.rank },
            {
              label: "Student",
              render: (r) => (
                <Link
                  className="underline"
                  href={`/dashboard/students/${r.studentId}`}
                >
                  {r.name}
                </Link>
              ),
            },
            { label: "Score", render: (r) => pct(r.score) },
            {
              label: "Marks",
              render: (r) =>
                r.marks === null
                  ? "-"
                  : `${r.marks}${b.maxMarks ? ` / ${b.maxMarks}` : ""}`,
            },
            {
              label: "Time",
              render: (r) =>
                r.timeTakenMinutes === null
                  ? "-"
                  : `${Math.round(r.timeTakenMinutes)} min`,
            },
            { label: "Attempts", render: (r) => r.attempts ?? "-" },
            { label: "Completed", render: (r) => date(r.completedAt) },
          ]}
        />
      )}
    </Section>
  )
}

function SponsorTab({ catalog }: { catalog: Catalog | null }) {
  const list = useLoad(() =>
    teacherApi<Sponsored>("teacher/sponsor-student/list")
  )
  const [open, setOpen] = useState(false)
  const allowed = list.data?.sponsorship.allowed
  return (
    <Section title="Sponsored students">
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={() => setOpen(true)} disabled={allowed === false}>
          Sponsor a student
        </Button>
        {allowed === false && (
          <span className="text-sm text-muted-foreground">
            Sponsoring needs the Starter plan or higher (you are on{" "}
            {list.data?.sponsorship.planBaseName}).{" "}
            <Link className="underline" href="/dashboard/plan">
              Upgrade
            </Link>
          </span>
        )}
      </div>
      <ErrorText>{list.error}</ErrorText>
      {list.loading && !list.data && <Loading />}
      {list.data && (
        <Table
          rows={list.data.sponsoredEnrollments}
          rowKey={(r) => r.id}
          empty="You have not sponsored anyone yet."
          columns={[
            {
              label: "Student",
              render: (r) => (
                <div className="flex flex-col">
                  <span>{r.studentName}</span>
                  <span className="text-xs text-muted-foreground">
                    {r.studentPhone}
                  </span>
                </div>
              ),
            },
            {
              label: "Item",
              render: (r) =>
                `${KIND_LABEL[r.contentType] ?? r.contentType}: ${r.contentTitle}`,
            },
            { label: "Price", render: (r) => money(r.itemPrice) },
            {
              label: "New account",
              render: (r) => (r.wasNewUser ? <Badge>New</Badge> : "-"),
            },
            { label: "Enrolled", render: (r) => date(r.enrolledAt) },
            {
              label: "Status",
              render: (r) => <StatusBadge status={r.orderStatus} />,
            },
          ]}
        />
      )}
      <SponsorDialog
        open={open}
        onOpenChange={setOpen}
        catalog={catalog}
        onEnrolled={list.reload}
      />
    </Section>
  )
}

function CertificatesTab() {
  const [page, setPage] = useState(1)
  const limit = 20
  const { data, error, loading } = useLoad(
    () =>
      teacherApi<Certs>("teacher/certificates/issued" + qs({ page, limit })),
    [page]
  )
  return (
    <Section title="Certificates issued">
      <ErrorText>{error}</ErrorText>
      {loading && !data && <Loading />}
      {data && (
        <>
          <Table
            rows={data.certificates}
            rowKey={(r) => r.id}
            empty="No certificates issued yet."
            columns={[
              { label: "Number", render: (r) => r.certificateNumber },
              {
                label: "Student",
                render: (r) => (
                  <Link
                    className="underline"
                    href={`/dashboard/students/${r.studentId}`}
                  >
                    {r.studentName}
                  </Link>
                ),
              },
              { label: "For", render: (r) => r.itemName },
              {
                label: "Type",
                render: (r) => (
                  <Badge variant="outline">
                    {r.certificateType.replace(/_/g, " ")}
                  </Badge>
                ),
              },
              {
                label: "Score",
                render: (r) =>
                  r.scorePercentage ? pct(Number(r.scorePercentage)) : "-",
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
          <Pager
            page={page}
            pageSize={limit}
            total={data.total}
            onPage={setPage}
          />
        </>
      )}
    </Section>
  )
}

export default function StudentsPage() {
  const catalog = useCatalog()
  const live = useLoad(() =>
    teacherApi<Leader>("teacher/performance/leaderboard").then(
      (l) => l.liveTests
    )
  )
  return (
    <div>
      <PageTitle>Students</PageTitle>
      <ErrorText>{catalog.error}</ErrorText>
      <Tabs defaultValue="roster">
        <TabsList className="flex-wrap">
          <TabsTrigger value="roster">Performance</TabsTrigger>
          <TabsTrigger value="enrolments">Enrolments</TabsTrigger>
          <TabsTrigger value="courses">Course progress</TabsTrigger>
          <TabsTrigger value="notes">Notes reading</TabsTrigger>
          <TabsTrigger value="leaderboard">Leaderboard</TabsTrigger>
          <TabsTrigger value="sponsor">Sponsor</TabsTrigger>
          <TabsTrigger value="certificates">Certificates</TabsTrigger>
        </TabsList>
        <TabsContent value="roster" className="pt-4">
          <RosterTab catalog={catalog.data} live={live.data ?? []} />
        </TabsContent>
        <TabsContent value="enrolments" className="pt-4">
          <EnrolmentsTab />
        </TabsContent>
        <TabsContent value="courses" className="pt-4">
          <CoursesTab />
        </TabsContent>
        <TabsContent value="notes" className="pt-4">
          <NotesTab />
        </TabsContent>
        <TabsContent value="leaderboard" className="pt-4">
          <LeaderboardTab />
        </TabsContent>
        <TabsContent value="sponsor" className="pt-4">
          <SponsorTab catalog={catalog.data} />
        </TabsContent>
        <TabsContent value="certificates" className="pt-4">
          <CertificatesTab />
        </TabsContent>
      </Tabs>
    </div>
  )
}
