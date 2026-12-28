"use client"

import {
  Check,
  ChevronDown,
  ChevronLeft,
  Flag,
  LayoutGrid,
  LogOut,
  Pause,
} from "lucide-react"
import { useRouter } from "next/navigation"
import { useEffect, useMemo, useRef, useState } from "react"
import { Button, ErrorText, Input } from "@/components/dash"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { LetterBubble } from "@/components/site/letter-bubble"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardAction,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Progress } from "@/components/ui/progress"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Spinner } from "@/components/ui/spinner"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { studentApi } from "@/lib/client"
import { cn } from "@/lib/utils"
import { CalculatorButton, CalculatorPanel } from "../../_components/calculator"
import { FullScreenButton } from "../../_components/full-screen"
import { Html } from "../../_components/html"
import { SaveButton, useSaved } from "../../_components/save-question"
import { resultsHref } from "../../_lib/attempt"
import { hasFormula, stripTags } from "../../_lib/html"
import {
  clock,
  isAnswered,
  savable,
  secs,
  toSubmitAnswers,
  type Answer,
  type Letter,
  type ProgressState,
  type Question,
  type Subject,
} from "../../_lib/portal"
import { useGuard } from "../../_lib/student"

const NO_LIMIT_CAP_SECONDS = 3 * 60 * 60
const MARKED_CLASS =
  "border-saving-foreground bg-saving text-saving-foreground hover:bg-saving"

export type Setup = {
  attemptId: number
  itemId: number
  live: string | null
  title: string
  subjects: Subject[]
  subjectWise: boolean
  questionWise: boolean
  noLimit: boolean
  durationSeconds: number
  startedAt: number
  restored: ProgressState | null
  liveSecondsLeft: number | null
  calculator: boolean
}

type Pos = { s: number; q: number }

const questionSeconds = (q: Question) =>
  q.durationSeconds && q.durationSeconds > 0 ? q.durationSeconds : 60

function initialState(setup: Setup) {
  const now = Date.now()
  const { subjects, subjectWise, questionWise, restored: r } = setup
  const ids = new Set(subjects.flatMap((s) => s.questions.map((q) => q.id)))

  const answers: Record<number, Answer> = {}
  const carried: [number, Answer][] = []
  for (const [id, a] of r?.answers ?? []) {
    if (ids.has(id)) answers[id] = a
    else carried.push([id, a])
  }
  const numText: Record<number, string> = {}
  for (const [id, a] of Object.entries(answers)) {
    if (a.type === "numerical") numText[Number(id)] = String(a.value)
  }

  const completed: number[] = []
  let s = 0
  if (subjectWise && r) {
    subjects.forEach((sub, i) => {
      if (r.subjectTimerStates?.[sub.name]?.submitted) completed.push(i)
    })
    const active = subjects.findIndex((sub) => sub.name === r.activeSubjectName)
    if (active >= 0 && !completed.includes(active)) s = active
    else {
      const open = subjects.findIndex((_, i) => !completed.includes(i))
      s = open >= 0 ? open : subjects.length - 1
    }
  }
  let q = 0
  if (r?.currentQuestionId != null) {
    for (let i = 0; i < subjects.length; i++) {
      const idx = subjects[i].questions.findIndex(
        (x) => x.id === r.currentQuestionId
      )
      if (idx >= 0) {
        if (!subjectWise || i === s) {
          s = i
          q = idx
        }
        break
      }
    }
  }

  const subject = subjects[s]
  const current = subject.questions[q]
  const savedSubject = subjectWise
    ? r?.subjectTimerStates?.[subject.name]
    : undefined
  const subjectSeconds =
    savedSubject && !savedSubject.submitted
      ? savedSubject.remaining
      : subject.durationMinutes * 60
  const qSeconds =
    r?.questionTimerSeconds != null && r.currentQuestionId === current.id
      ? Math.max(1, r.questionTimerSeconds)
      : questionSeconds(current)

  let wholeDeadline = setup.startedAt + setup.durationSeconds * 1000
  if (setup.live && setup.liveSecondsLeft != null) {
    wholeDeadline = Math.min(wholeDeadline, now + setup.liveSecondsLeft * 1000)
  }

  return {
    now,
    answers,
    carried,
    numText,
    completed,
    pos: { s, q } as Pos,
    marked: r?.markedForReview ?? [],
    visited: [...new Set([...(r?.visitedQuestionIds ?? []), current.id])],
    expired: r?.expiredQuestionIds ?? [],
    subjectDeadline:
      subjectWise && subjectSeconds > 0 ? now + subjectSeconds * 1000 : null,
    qDeadline: questionWise ? now + qSeconds * 1000 : null,
    wholeDeadline,
  }
}

export function AttemptRunner({ setup }: { setup: Setup }) {
  const router = useRouter()
  const guard = useGuard()
  const saved = useSaved()
  const {
    attemptId,
    itemId,
    live,
    subjects,
    subjectWise,
    questionWise,
    noLimit,
  } = setup

  const [init] = useState(() => initialState(setup))
  const [now, setNow] = useState(init.now)
  const [answers, setAnswers] = useState(init.answers)
  const [numText, setNumText] = useState(init.numText)
  const [pos, setPos] = useState(init.pos)
  const [completed, setCompleted] = useState(init.completed)
  const [marked, setMarked] = useState(init.marked)
  const [visited, setVisited] = useState(init.visited)
  const [expired, setExpired] = useState(init.expired)
  const [subjectDeadline, setSubjectDeadline] = useState(init.subjectDeadline)
  const [qDeadline, setQDeadline] = useState(init.qDeadline)
  const [phase, setPhase] = useState<"running" | "submitting" | "done">(
    "running"
  )
  const [timeUp, setTimeUp] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [dialog, setDialog] = useState<null | "submit" | "subject" | "leave">(
    null
  )
  const [leaveError, setLeaveError] = useState<string | null>(null)
  const [pausing, setPausing] = useState(false)
  const [calculatorOpen, setCalculatorOpen] = useState(false)
  const [listOpen, setListOpen] = useState(false)
  const [subjectsOpen, setSubjectsOpen] = useState(false)
  const submitting = useRef(false)
  const saveQueue = useRef<Promise<unknown>>(Promise.resolve())

  const allIds = useMemo(
    () => new Set(subjects.flatMap((s) => s.questions.map((q) => q.id))),
    [subjects]
  )
  const subject = subjects[pos.s]
  const question = subject.questions[pos.q]
  const lastSubject = subjects.length - 1
  const answeredCount = [...allIds].filter((id) =>
    isAnswered(answers[id])
  ).length
  const backHref = live
    ? `/learn/live/${encodeURIComponent(live)}`
    : `/learn/item/${itemId}`

  function remainingSeconds() {
    if (noLimit) return (Date.now() - setup.startedAt) / 1000
    if (subjectWise)
      return subjectDeadline == null ? 0 : (subjectDeadline - Date.now()) / 1000
    return (init.wholeDeadline - Date.now()) / 1000
  }

  function snapshot(): ProgressState {
    const subjectTimerStates: ProgressState["subjectTimerStates"] = {}
    if (subjectWise) {
      subjects.forEach((sub, i) => {
        if (i === pos.s)
          subjectTimerStates[sub.name.slice(0, 300)] = {
            remaining: secs(remainingSeconds()),
            submitted: false,
          }
        else if (completed.includes(i))
          subjectTimerStates[sub.name.slice(0, 300)] = {
            remaining: 0,
            submitted: true,
          }
      })
    }
    const own = Object.entries(answers)
      .filter(([, a]) => savable(a))
      .map(([id, a]) => [Number(id), a] as [number, Answer])
    return {
      v: 1,
      answers: [...own, ...init.carried].slice(0, 2000),
      currentQuestionId: question.id,
      markedForReview: marked.slice(0, 2000),
      visitedQuestionIds: visited.slice(0, 2000),
      timeRemaining: secs(remainingSeconds()),
      subjectTimerStates,
      activeSubjectName: subject.name.slice(0, 300),
      expiredQuestionIds: expired.slice(0, 2000),
      questionTimerSeconds:
        questionWise && qDeadline != null
          ? secs((qDeadline - Date.now()) / 1000)
          : null,
    }
  }

  function saveNow(): Promise<boolean> {
    if (phase !== "running" || submitting.current) return Promise.resolve(false)
    const state = snapshot()
    const elapsedSeconds = secs((Date.now() - setup.startedAt) / 1000)
    const run = () =>
      studentApi("student/test-item/save-progress", {
        attemptId,
        elapsedSeconds,
        state,
      }).then(
        () => true,
        () => false
      )
    const next = saveQueue.current.then(run)
    saveQueue.current = next
    return next
  }

  async function submit(fromTimer: boolean) {
    if (submitting.current) return
    submitting.current = true
    if (fromTimer) {
      setTimeUp(true)
      setDialog(null)
      setListOpen(false)
      setSubjectsOpen(false)
    }
    setPhase("submitting")
    setSubmitError(null)
    try {
      await guard(() =>
        studentApi("student/test-item/submit-attempt", {
          attemptId,
          answers: toSubmitAnswers(answers, allIds),
        })
      )
      setPhase("done")
      router.replace(resultsHref(itemId, live))
    } catch (e) {
      setSubmitError(
        e instanceof Error ? e.message : "Could not submit the test"
      )
      setPhase("running")
    } finally {
      submitting.current = false
    }
  }

  function goTo(s: number, q: number) {
    const target = subjects[s].questions[q]
    setPos({ s, q })
    setVisited((v) => (v.includes(target.id) ? v : [...v, target.id]))
    if (questionWise) setQDeadline(Date.now() + questionSeconds(target) * 1000)
    // The phone layout keeps its buttons on screen, so the page can be far down a long question.
    if (!window.matchMedia("(min-width: 64rem)").matches) window.scrollTo(0, 0)
  }

  function finishSubject() {
    setDialog(null)
    if (pos.s >= lastSubject) return
    const nextS = pos.s + 1
    setCompleted((c) => (c.includes(pos.s) ? c : [...c, pos.s]))
    goTo(nextS, 0)
    const minutes = subjects[nextS].durationMinutes
    setSubjectDeadline(minutes > 0 ? Date.now() + minutes * 60000 : null)
  }

  function atEnd() {
    setDialog(subjectWise && pos.s < lastSubject ? "subject" : "submit")
  }

  function next() {
    if (pos.q < subject.questions.length - 1) return goTo(pos.s, pos.q + 1)
    if (!subjectWise && pos.s < lastSubject) return goTo(pos.s + 1, 0)
    atEnd()
  }

  function expireCurrent(manual: boolean) {
    const isLast =
      pos.q >= subject.questions.length - 1 &&
      (pos.s >= lastSubject || subjectWise)
    if (manual && isLast) return atEnd()
    setExpired((e) => (e.includes(question.id) ? e : [...e, question.id]))
    if (pos.q < subject.questions.length - 1) goTo(pos.s, pos.q + 1)
    else if (subjectWise && pos.s < lastSubject) finishSubject()
    else if (!subjectWise && pos.s < lastSubject) goTo(pos.s + 1, 0)
    else {
      setQDeadline(null)
      void submit(true)
    }
  }

  function tick() {
    const t = Date.now()
    setNow(t)
    if (phase !== "running" || timeUp) return
    if (noLimit) {
      if (t - setup.startedAt >= NO_LIMIT_CAP_SECONDS * 1000) void submit(true)
      return
    }
    if (subjectWise) {
      if (subjectDeadline != null && t >= subjectDeadline) {
        if (pos.s < lastSubject) finishSubject()
        else void submit(true)
        return
      }
    } else if (!questionWise && t >= init.wholeDeadline) {
      void submit(true)
      return
    }
    if (questionWise && qDeadline != null && t >= qDeadline)
      expireCurrent(false)
  }

  const tickRef = useRef(tick)
  const saveRef = useRef(saveNow)
  useEffect(() => {
    tickRef.current = tick
    saveRef.current = saveNow
  })

  useEffect(() => {
    const ticker = setInterval(() => tickRef.current(), 1000)
    const saver = setInterval(() => void saveRef.current(), 30000)
    const onHide = () => {
      if (document.visibilityState === "hidden") void saveRef.current()
    }
    document.addEventListener("visibilitychange", onHide)
    return () => {
      clearInterval(ticker)
      clearInterval(saver)
      document.removeEventListener("visibilitychange", onHide)
    }
  }, [])

  useEffect(() => {
    if (phase !== "running") return
    const t = setTimeout(() => void saveRef.current(), 1500)
    return () => clearTimeout(t)
  }, [answers, pos, marked, phase])

  useEffect(() => {
    if (phase === "done") return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [phase])

  function setAnswer(id: number, a: Answer | null) {
    setAnswers((prev) => {
      const nextAnswers = { ...prev }
      if (a && isAnswered(a)) nextAnswers[id] = a
      else delete nextAnswers[id]
      return nextAnswers
    })
  }

  function clearAnswer(id: number) {
    setAnswer(id, null)
    setNumText((t) => {
      const copy = { ...t }
      delete copy[id]
      return copy
    })
  }

  async function pauseAndLeave() {
    setPausing(true)
    const ok = await saveNow()
    setPausing(false)
    if (ok) {
      setPhase("done")
      router.push(backHref)
    } else {
      setLeaveError(
        "Could not save your test. If you leave now, answers since the last save are lost."
      )
      setDialog("leave")
    }
  }

  async function leaveLive() {
    setPausing(true)
    await saveNow()
    setPausing(false)
    setPhase("done")
    router.push(backHref)
  }

  // Clock shown in the header
  let clockText: string
  let clockPercent: number
  // The phone header has room for the time alone, with what it counts underneath.
  let shortClock: string
  let clockLabel = setup.title
  if (noLimit) {
    const elapsed = (now - setup.startedAt) / 1000
    clockText = `Time taken ${clock(elapsed)}`
    shortClock = clock(elapsed)
    clockLabel = "Time taken"
    clockPercent = (elapsed / NO_LIMIT_CAP_SECONDS) * 100
  } else if (subjectWise) {
    const total = subject.durationMinutes * 60
    const left = subjectDeadline == null ? 0 : (subjectDeadline - now) / 1000
    clockText =
      subjectDeadline == null
        ? `${subject.name}: no time limit`
        : `${subject.name}: ${clock(left)} left`
    shortClock =
      subjectDeadline == null ? "No time limit" : `${clock(left)} left`
    clockLabel = subject.name
    clockPercent = total > 0 ? (left / total) * 100 : 100
  } else if (!questionWise) {
    const left = (init.wholeDeadline - now) / 1000
    clockText = `${clock(left)} left`
    shortClock = clockText
    clockPercent =
      setup.durationSeconds > 0 ? (left / setup.durationSeconds) * 100 : 100
  } else {
    const left = qDeadline == null ? 0 : (qDeadline - now) / 1000
    clockText = `This question: ${clock(left)} left`
    shortClock = `${clock(left)} left`
    clockLabel = "This question"
    clockPercent = (left / questionSeconds(question)) * 100
  }
  clockPercent = Math.max(0, Math.min(100, clockPercent))

  // Attempt limit for the current section, or the subject when no section sets one
  const section = subject.sections.find((s) => s.key === question.sectionKey)
  let limit: { label: string; max: number; used: number } | null = null
  if (section?.maxAttempts != null) {
    limit = {
      label: section.name || "this section",
      max: section.maxAttempts,
      used: section.ids.filter((id) => isAnswered(answers[id])).length,
    }
  } else if (
    !subject.sections.some((s) => s.maxAttempts != null) &&
    subject.maxAttempts != null
  ) {
    limit = {
      label: subject.name,
      max: subject.maxAttempts,
      used: subject.questions.filter((q) => isAnswered(answers[q.id])).length,
    }
  }
  const current = answers[question.id]
  const blocked = Boolean(
    limit && limit.used >= limit.max && !isAnswered(current)
  )
  const locked =
    phase !== "running" || timeUp || expired.includes(question.id) || blocked
  const canClear = !locked && isAnswered(current)
  const isMarked = marked.includes(question.id)
  const running = phase === "running" && !timeUp
  const endsSubject = subjectWise && pos.s < lastSubject

  function previous() {
    if (pos.q > 0) goTo(pos.s, pos.q - 1)
    else goTo(pos.s - 1, subjects[pos.s - 1].questions.length - 1)
  }
  const noPrevious = pos.q === 0 && (subjectWise || pos.s === 0)

  function toggleMark() {
    setMarked((m) =>
      m.includes(question.id)
        ? m.filter((x) => x !== question.id)
        : [...m, question.id]
    )
  }

  function askLeave() {
    setLeaveError(null)
    setDialog("leave")
  }

  // With a timer for each subject or question, students move on in order.
  const fixedOrder = subjectWise || questionWise
  function openSubject(s: number) {
    if (s !== pos.s) goTo(s, 0)
  }

  const palette = {
    subject,
    currentId: question.id,
    answers,
    marked,
    visited,
    disabled: questionWise,
  }

  // Below lg the clock and subjects stay at the top, the main buttons stay at the
  // bottom, and the question list opens over the page.
  return (
    <div className="flex flex-col gap-4 max-lg:pb-20">
      <div className="flex flex-col max-lg:sticky max-lg:top-0 max-lg:z-30 max-lg:-mx-4 max-lg:-mt-6 max-lg:border-b max-lg:bg-background sm:max-lg:-mx-6 lg:gap-4">
        <div className="flex items-center gap-2 px-4 py-2 sm:px-6 lg:hidden">
          <Button
            variant="outline"
            size="lg"
            className="max-[22.5rem]:px-3 max-[22.5rem]:[&_svg]:hidden"
            aria-label={live ? "Leave" : "Pause and leave"}
            disabled={pausing || phase !== "running" || (!live && timeUp)}
            onClick={live ? askLeave : pauseAndLeave}
          >
            {pausing ? (
              <Spinner />
            ) : live ? (
              <LogOut aria-hidden />
            ) : (
              <Pause aria-hidden />
            )}
            {live ? "Leave" : "Pause"}
          </Button>
          <div className="min-w-0 flex-1 ps-1">
            <p className="truncate text-lg leading-tight font-bold tabular-nums">
              {shortClock}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {clockLabel}
            </p>
          </div>
          <Button
            variant="outline"
            size="lg"
            aria-label={endsSubject ? `Finish ${subject.name}` : undefined}
            disabled={!running}
            onClick={() => setDialog(endsSubject ? "subject" : "submit")}
          >
            {endsSubject ? "Finish" : "Submit"}
          </Button>
        </div>
        <Progress
          value={clockPercent}
          aria-label="Time"
          className="**:data-[slot=progress-track]:h-1 **:data-[slot=progress-track]:rounded-none lg:hidden"
        />

        <Card size="sm" className="max-lg:hidden">
          <CardHeader>
            <CardTitle>{setup.title}</CardTitle>
            <CardAction className="flex flex-wrap justify-end gap-2">
              {setup.calculator && (
                <CalculatorButton
                  open={calculatorOpen}
                  onToggle={() => setCalculatorOpen((o) => !o)}
                />
              )}
              <FullScreenButton />
              {live ? (
                <Button
                  variant="outline"
                  size="sm"
                  disabled={pausing || phase !== "running"}
                  onClick={askLeave}
                >
                  Leave
                </Button>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  disabled={pausing || phase !== "running" || timeUp}
                  onClick={pauseAndLeave}
                >
                  {pausing ? "Saving..." : "Pause and leave"}
                </Button>
              )}
              {endsSubject ? (
                <Button
                  size="sm"
                  disabled={phase !== "running" || timeUp}
                  onClick={() => setDialog("subject")}
                >
                  Finish {subject.name}
                </Button>
              ) : (
                <Button
                  size="sm"
                  disabled={phase !== "running" || timeUp}
                  onClick={() => setDialog("submit")}
                >
                  Submit test
                </Button>
              )}
            </CardAction>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            <Progress value={clockPercent}>
              <span className="text-lg leading-none font-bold tabular-nums">
                {clockText}
              </span>
              <span className="ms-auto text-sm text-muted-foreground">
                {answeredCount} of {allIds.size} answered
              </span>
            </Progress>
          </CardContent>
        </Card>

        <div
          className={cn(
            "flex items-center gap-2 px-4 py-2 sm:px-6 lg:p-0",
            subjects.length === 1 && "lg:hidden"
          )}
        >
          {/* Subject names rarely fit side by side on a phone, so there it is one picker. */}
          {subjects.length > 1 && !fixedOrder ? (
            <Button
              variant="outline"
              size="lg"
              className="min-w-0 flex-1 justify-between md:hidden"
              aria-haspopup="dialog"
              aria-label={`Subject: ${subject.name}. Change`}
              onClick={() => setSubjectsOpen(true)}
            >
              <span className="truncate">{subject.name}</span>
              <ChevronDown className="text-muted-foreground" aria-hidden />
            </Button>
          ) : (
            <div
              className={cn(
                "min-w-0 flex-1",
                subjects.length > 1 && "md:hidden"
              )}
            >
              <p className="truncate text-sm font-semibold">{subject.name}</p>
              {subjects.length > 1 && (
                <p className="text-xs text-muted-foreground">
                  Subject {pos.s + 1} of {subjects.length}
                </p>
              )}
            </div>
          )}
          {subjects.length > 1 && (
            <Tabs
              value={pos.s}
              onValueChange={(v) => openSubject(Number(v))}
              className="min-w-0 flex-1 max-md:hidden"
            >
              <TabsList className="flex-wrap justify-start rounded-3xl group-data-horizontal/tabs:h-auto">
                {subjects.map((sub, i) => (
                  <TabsTrigger
                    key={i}
                    value={i}
                    className="flex-none"
                    disabled={fixedOrder && i !== pos.s}
                  >
                    {sub.name}
                    {completed.includes(i) && " (done)"}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          )}
          {setup.calculator && (
            <div className="lg:hidden">
              <CalculatorButton
                iconOnly
                open={calculatorOpen}
                onToggle={() => setCalculatorOpen((o) => !o)}
              />
            </div>
          )}
          <Button
            variant="outline"
            size="lg"
            className="lg:hidden"
            aria-haspopup="dialog"
            onClick={() => setListOpen(true)}
          >
            <LayoutGrid aria-hidden />
            Questions
          </Button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
        <Card className="max-sm:[--card-spacing:--spacing(4)]">
          <CardHeader className="gap-y-0 max-lg:items-center">
            <div className="min-w-0">
              <CardTitle className="max-lg:text-lg max-sm:text-base">
                Question {pos.q + 1} of {subject.questions.length}
              </CardTitle>
              {section?.name && (
                <p className="text-sm text-muted-foreground lg:hidden">
                  {section.name}
                </p>
              )}
            </div>
            <CardAction className="flex flex-wrap items-center gap-1 max-lg:row-span-1 max-lg:self-center">
              {section?.name && (
                <Badge variant="outline" className="max-lg:hidden">
                  {section.name}
                </Badge>
              )}
              {question.positiveMarks != null && (
                <Badge variant="secondary">
                  +{Number(question.positiveMarks)}
                </Badge>
              )}
              {Number(question.negativeMarks) > 0 && (
                <Badge variant="destructive">
                  -{Number(question.negativeMarks)}
                </Badge>
              )}
              <SaveButton
                iconOnly
                id={question.id}
                saved={saved}
                className="lg:hidden"
              />
            </CardAction>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {saved.failed === question.id && (
              <p role="alert" className="text-sm text-destructive lg:hidden">
                Could not save the question. Try again.
              </p>
            )}
            {question.paragraphText && (
              <div className="rounded-lg bg-muted p-3">
                <Html html={question.paragraphText} />
              </div>
            )}
            <Html html={question.questionText} className="sm:text-lg" />

            <AnswerInput
              question={question}
              answer={current}
              numText={numText[question.id] ?? ""}
              disabled={locked}
              onAnswer={(a) => setAnswer(question.id, a)}
              onNumText={(text) =>
                setNumText((t) => ({ ...t, [question.id]: text }))
              }
            />

            {expired.includes(question.id) && (
              <p className="text-sm text-muted-foreground">
                Time for this question is over.
              </p>
            )}
            {limit && (
              <p className="text-sm text-muted-foreground">
                {blocked
                  ? `You have answered the maximum ${limit.max} questions in ${limit.label}. Clear another answer to answer this one.`
                  : `Answer up to ${limit.max} questions in ${limit.label} (${limit.used} so far).`}
              </p>
            )}
          </CardContent>
          <CardFooter
            className={cn("flex flex-wrap gap-2", !canClear && "max-lg:hidden")}
          >
            {!questionWise && (
              <Button
                variant="outline"
                className="max-lg:hidden"
                disabled={noPrevious}
                onClick={previous}
              >
                Previous
              </Button>
            )}
            <Button
              variant="outline"
              disabled={!canClear}
              onClick={() => clearAnswer(question.id)}
            >
              Clear response
            </Button>
            <Button
              variant="outline"
              className={cn("max-lg:hidden", isMarked && MARKED_CLASS)}
              aria-pressed={isMarked}
              onClick={toggleMark}
            >
              {isMarked ? "Marked for review" : "Mark for review"}
            </Button>
            <div className="flex flex-wrap gap-2 max-lg:hidden">
              <SaveButton id={question.id} saved={saved} />
            </div>
            <Button
              className="ms-auto max-lg:hidden"
              disabled={!running}
              onClick={() => (questionWise ? expireCurrent(true) : next())}
            >
              Save and next
            </Button>
          </CardFooter>
        </Card>

        <Card size="sm" className="max-lg:hidden">
          <CardHeader>
            <CardTitle>{subject.name}</CardTitle>
          </CardHeader>
          <CardContent>
            <QuestionPalette {...palette} onPick={(q) => goTo(pos.s, q)} />
          </CardContent>
        </Card>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-background px-4 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] sm:px-6 lg:hidden">
        <div className="mx-auto flex max-w-2xl gap-2">
          {!questionWise && (
            <Button
              variant="outline"
              className="size-11"
              aria-label="Previous question"
              disabled={noPrevious}
              onClick={previous}
            >
              <ChevronLeft className="size-5" aria-hidden />
            </Button>
          )}
          <Button
            variant="outline"
            className={cn("h-11 px-4", isMarked && MARKED_CLASS)}
            aria-label="Mark for review"
            aria-pressed={isMarked}
            onClick={toggleMark}
          >
            <Flag aria-hidden fill={isMarked ? "currentColor" : "none"} />
            {isMarked ? "Marked" : "Mark"}
          </Button>
          <Button
            className="h-11 flex-1 text-base"
            disabled={!running}
            onClick={() => (questionWise ? expireCurrent(true) : next())}
          >
            Save and next
          </Button>
        </div>
      </div>

      <Sheet open={listOpen} onOpenChange={setListOpen}>
        <SheetContent
          side="bottom"
          className="max-h-[85dvh] rounded-t-3xl lg:hidden"
        >
          <SheetHeader className="px-4 pe-14 pt-5 pb-3 sm:px-6">
            <SheetTitle className="text-lg font-bold">
              {subject.name}
            </SheetTitle>
            <SheetDescription>
              {answeredCount} of {allIds.size} answered in the whole test
            </SheetDescription>
          </SheetHeader>
          <div className="overflow-y-auto px-4 pt-1 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-6">
            <QuestionPalette
              {...palette}
              large
              onPick={(q) => {
                setListOpen(false)
                goTo(pos.s, q)
              }}
            />
          </div>
        </SheetContent>
      </Sheet>

      <Sheet open={subjectsOpen} onOpenChange={setSubjectsOpen}>
        <SheetContent
          side="bottom"
          className="max-h-[85dvh] rounded-t-3xl md:hidden"
        >
          <SheetHeader className="px-4 pe-14 pt-5 pb-3 sm:px-6">
            <SheetTitle className="text-lg font-bold">Subjects</SheetTitle>
            <SheetDescription>
              {answeredCount} of {allIds.size} answered in the whole test
            </SheetDescription>
          </SheetHeader>
          <ul className="flex flex-col gap-2 overflow-y-auto px-4 pt-1 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-6">
            {subjects.map((sub, i) => (
              <li key={i}>
                <SubjectOption
                  subject={sub}
                  active={i === pos.s}
                  answers={answers}
                  marked={marked}
                  onPick={() => {
                    setSubjectsOpen(false)
                    openSubject(i)
                  }}
                />
              </li>
            ))}
          </ul>
        </SheetContent>
      </Sheet>

      {setup.calculator && (
        <CalculatorPanel
          hidden={!calculatorOpen}
          onClose={() => setCalculatorOpen(false)}
        />
      )}

      <AlertDialog
        open={dialog === "submit"}
        onOpenChange={(o) => !o && phase === "running" && setDialog(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Submit the test?</AlertDialogTitle>
            <AlertDialogDescription>
              You answered {answeredCount} of {allIds.size} questions
              {marked.length > 0 && `, ${marked.length} marked for review`}. You
              cannot change your answers after submitting.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {!timeUp && <ErrorText>{submitError}</ErrorText>}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={phase !== "running"}>
              Keep going
            </AlertDialogCancel>
            <Button
              disabled={phase !== "running"}
              onClick={() => submit(false)}
            >
              {phase === "submitting" ? "Submitting..." : "Submit"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={dialog === "subject"}
        onOpenChange={(o) => !o && setDialog(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Finish {subject.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              You cannot come back to this subject. The next subject starts with
              its own timer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep going</AlertDialogCancel>
            <Button onClick={finishSubject}>Finish subject</Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={dialog === "leave"}
        onOpenChange={(o) => !o && setDialog(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Leave the test?</AlertDialogTitle>
            <AlertDialogDescription>
              {leaveError ??
                "The clock keeps running while you are away. Come back from the live test page before it ends to finish."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Stay</AlertDialogCancel>
            <Button
              variant="destructive"
              disabled={pausing}
              onClick={() => {
                if (leaveError) {
                  setPhase("done")
                  router.push(backHref)
                } else void leaveLive()
              }}
            >
              {leaveError ? "Leave anyway" : "Leave"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={timeUp}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Time is up</AlertDialogTitle>
            <AlertDialogDescription>
              {submitError
                ? "Your answers could not be submitted."
                : "Submitting your answers..."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {phase === "submitting" && <Spinner />}
          <ErrorText>{submitError}</ErrorText>
          {submitError && (
            <AlertDialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setPhase("done")
                  router.push(backHref)
                }}
              >
                Leave test
              </Button>
              <Button onClick={() => submit(true)}>Try again</Button>
            </AlertDialogFooter>
          )}
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

// One subject in the phone's subject list, with how much of it is done.
function SubjectOption({
  subject,
  active,
  answers,
  marked,
  onPick,
}: {
  subject: Subject
  active: boolean
  answers: Record<number, Answer>
  marked: number[]
  onPick: () => void
}) {
  const total = subject.questions.length
  const done = subject.questions.filter((q) => isAnswered(answers[q.id])).length
  const review = subject.questions.filter((q) => marked.includes(q.id)).length
  return (
    <button
      type="button"
      aria-current={active ? "true" : undefined}
      onClick={onPick}
      className={cn(
        "flex w-full items-center gap-3 rounded-2xl border p-3.5 text-start transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset",
        active ? "border-primary bg-accent" : "hover:bg-muted"
      )}
    >
      <span className="min-w-0 flex-1">
        <span className="block text-base leading-snug font-semibold">
          {subject.name}
        </span>
        <span className="mt-0.5 block text-sm text-muted-foreground">
          {done} of {total} answered
          {review > 0 && `, ${review} marked`}
        </span>
        <span
          aria-hidden
          className="mt-2 block h-1.5 overflow-hidden rounded-full bg-border"
        >
          <span
            className="block h-full rounded-full bg-ring"
            style={{ width: `${(done / total) * 100}%` }}
          />
        </span>
      </span>
      <span
        aria-hidden
        className={cn(
          "flex size-6 shrink-0 items-center justify-center rounded-full border-[1.5px]",
          active
            ? "border-primary bg-primary text-primary-foreground"
            : "border-input"
        )}
      >
        {active && <Check className="size-4" />}
      </span>
    </button>
  )
}

// The numbers of one subject's questions, coloured by how far each one has got.
function QuestionPalette({
  subject,
  currentId,
  answers,
  marked,
  visited,
  disabled,
  large,
  onPick,
}: {
  subject: Subject
  currentId: number
  answers: Record<number, Answer>
  marked: number[]
  visited: number[]
  disabled: boolean
  // Bigger targets for fingers.
  large?: boolean
  onPick: (index: number) => void
}) {
  const indexOf = new Map(subject.questions.map((q, i) => [q.id, i]))
  return (
    <div className="flex flex-col gap-3">
      {subject.sections.map((sec) => (
        <div key={sec.key} className="flex flex-col gap-2">
          {sec.name && subject.sections.length > 1 && (
            <span className="text-xs font-medium text-muted-foreground">
              {sec.name}
            </span>
          )}
          <div
            className={cn(
              "grid",
              large
                ? "grid-cols-[repeat(auto-fill,minmax(3rem,1fr))] justify-items-center gap-y-2.5 py-1"
                : "grid-cols-5 gap-1.5"
            )}
          >
            {sec.ids.map((id) => {
              const idx = indexOf.get(id) ?? 0
              return (
                <Button
                  key={id}
                  size="icon-sm"
                  variant={
                    isAnswered(answers[id])
                      ? "default"
                      : visited.includes(id)
                        ? "secondary"
                        : "outline"
                  }
                  disabled={disabled}
                  className={cn(
                    "rounded-full text-base tabular-nums",
                    large ? "size-11" : "size-9",
                    marked.includes(id) && MARKED_CLASS,
                    id === currentId && "ring-2 ring-ring ring-offset-2"
                  )}
                  onClick={() => onPick(idx)}
                  aria-label={`Question ${idx + 1}`}
                  aria-current={id === currentId ? "true" : undefined}
                >
                  {idx + 1}
                </Button>
              )
            })}
          </div>
        </div>
      ))}
      <div className="flex flex-wrap gap-1.5 pt-2">
        <Badge>Answered</Badge>
        <Badge variant="outline" className={MARKED_CLASS}>
          Marked
        </Badge>
        <Badge variant="secondary">Seen</Badge>
        <Badge variant="outline">Not seen</Badge>
      </div>
    </div>
  )
}

function AnswerInput({
  question,
  answer,
  numText,
  disabled,
  onAnswer,
  onNumText,
}: {
  question: Question
  answer: Answer | undefined
  numText: string
  disabled: boolean
  onAnswer: (a: Answer | null) => void
  onNumText: (text: string) => void
}) {
  const optionClass =
    "group/option flex cursor-pointer items-center gap-3 rounded-lg border p-2.5 text-base font-normal leading-normal hover:border-input has-data-checked:border-primary has-data-checked:bg-accent has-focus-visible:ring-3 has-focus-visible:ring-ring/50 has-data-disabled:cursor-not-allowed"

  if (question.kind === "single") {
    return (
      <RadioGroup
        value={answer?.type === "single" ? answer.value : null}
        disabled={disabled}
        onValueChange={(v) => onAnswer({ type: "single", value: v as Letter })}
      >
        {question.letters.map((l) => (
          <Label key={l} className={optionClass}>
            <RadioGroupItem value={l} className="sr-only absolute!" />
            <LetterBubble letter={l} />
            <span className="sr-only">{l}.</span>
            <Html html={question[`option${l}`]} className="min-w-0 flex-1" />
          </Label>
        ))}
      </RadioGroup>
    )
  }

  if (question.kind === "multiple") {
    const chosen = answer?.type === "multiple" ? answer.value : []
    return (
      <div className="flex flex-col gap-3">
        <p className="text-sm text-muted-foreground">
          Select all correct options.
        </p>
        {question.letters.map((l) => (
          <Label key={l} className={optionClass}>
            <Checkbox
              className="sr-only absolute!"
              checked={chosen.includes(l)}
              disabled={disabled}
              onCheckedChange={(c) =>
                onAnswer({
                  type: "multiple",
                  value: c
                    ? [...chosen.filter((x) => x !== l), l].sort()
                    : chosen.filter((x) => x !== l),
                })
              }
            />
            <LetterBubble letter={l} />
            <span className="sr-only">{l}.</span>
            <Html html={question[`option${l}`]} className="min-w-0 flex-1" />
          </Label>
        ))}
      </div>
    )
  }

  if (question.kind === "numerical") {
    return (
      <div className="flex max-w-xs flex-col gap-2">
        <Label htmlFor={`num-${question.id}`}>Your answer</Label>
        <Input
          id={`num-${question.id}`}
          inputMode="decimal"
          value={numText}
          disabled={disabled}
          onChange={(e) => {
            const text = e.target.value
            if (!/^-?\d*\.?\d*$/.test(text)) return
            onNumText(text)
            const n = Number(text)
            onAnswer(
              text.trim() && text !== "-" && text !== "." && Number.isFinite(n)
                ? { type: "numerical", value: n }
                : null
            )
          }}
        />
      </div>
    )
  }

  const left = question.matchData?.leftItems ?? []
  const right = question.matchData?.rightItems ?? []
  const matches = answer?.type === "match" ? answer.value : {}
  const letter = (j: number) => String.fromCharCode(65 + j)
  // A dropdown can only hold plain text, so formulas are listed above and picked by letter.
  const listed = right.some(hasFormula)
  if (left.length === 0)
    return <ErrorText>This question cannot be shown here.</ErrorText>
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">
        Match each item in column A with one in column B.
      </p>
      {listed && (
        <div className="rounded-lg bg-muted p-3">
          <p className="mb-2 text-sm font-semibold">Column B</p>
          <ul className="flex flex-col gap-2">
            {right.map((r, j) => (
              <li key={j} className="flex gap-2">
                <span className="font-medium">{letter(j)}.</span>
                <Html html={r} className="min-w-0 flex-1" />
              </li>
            ))}
          </ul>
        </div>
      )}
      {left.map((item, i) => (
        <div key={i} className="grid items-center gap-2 sm:grid-cols-2">
          <div className="flex gap-2">
            <span className="font-medium">{i + 1}.</span>
            <Html html={item} className="min-w-0 flex-1" />
          </div>
          <NativeSelect
            className="w-full"
            value={matches[item] ?? ""}
            disabled={disabled}
            onChange={(e) => {
              const nextMatches = { ...matches }
              if (e.target.value) nextMatches[item] = e.target.value
              else delete nextMatches[item]
              onAnswer({ type: "match", value: nextMatches })
            }}
          >
            <NativeSelectOption value="">Select a match</NativeSelectOption>
            {right.map((r, j) => (
              <NativeSelectOption key={j} value={r}>
                {hasFormula(r) ? letter(j) : `${letter(j)}. ${stripTags(r)}`}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
      ))}
    </div>
  )
}
