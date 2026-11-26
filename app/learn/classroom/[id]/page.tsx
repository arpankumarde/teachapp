"use client"

import { useParams } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import {
  Button,
  ErrorText,
  LinkButton,
  Loading,
  PageTitle,
  Section,
  useAction,
} from "@/components/dash"
import { StatusBadge, istDate, useNow } from "@/components/live"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { qs, studentApi } from "@/lib/client"
import { useGuard, useStudentLoad } from "../../_lib/student"

type Details = {
  id: string
  title: string
  teacherName: string
  startTime: string
  durationMinutes: number
  status: string
  joinWindow: { isOpen: boolean; opensAt: string; closesAt: string }
  videoProvider: "mock" | "daily"
}

type Join = {
  url: string
  token: string
  provider: "mock" | "daily"
  attendanceId: string
}

function leave(attendanceId: string) {
  // keepalive lets the request finish while the page unloads.
  fetch("/api/student/mentorship/classroom/leave", {
    method: "POST",
    keepalive: true,
    headers: { "Content-Type": "application/json", "x-teachapp": "1" },
    body: JSON.stringify({ json: { attendanceId } }),
  }).catch(() => {})
}

export default function ClassroomPage() {
  const { id } = useParams<{ id: string }>()
  const now = useNow()
  const guard = useGuard()
  const action = useAction()
  const [call, setCall] = useState<Join | null>(null)
  const attendance = useRef<string | null>(null)

  const details = useStudentLoad(
    () =>
      studentApi<Details>(
        "mentorship/classroom/details" + qs({ kind: "booking", id })
      ),
    [id]
  )

  useEffect(() => {
    const onUnload = () => attendance.current && leave(attendance.current)
    window.addEventListener("pagehide", onUnload)
    return () => {
      window.removeEventListener("pagehide", onUnload)
      onUnload()
    }
  }, [])

  if (details.loading && !details.data) return <Loading />
  if (details.error) return <ErrorText>{details.error}</ErrorText>
  const d = details.data
  if (!d) return null

  const opensAt = new Date(d.joinWindow.opensAt).getTime()
  const closesAt = new Date(d.joinWindow.closesAt).getTime()
  const open = d.status === "scheduled" && now >= opensAt && now <= closesAt

  const join = () =>
    action.run(async () => {
      const res = await guard(() =>
        studentApi<Join>("mentorship/classroom/join", { kind: "booking", id })
      )
      attendance.current = res.attendanceId
      setCall(res)
    })

  const end = () => {
    if (attendance.current) leave(attendance.current)
    attendance.current = null
    setCall(null)
    details.reload()
  }

  if (call) {
    const src = `${call.url}${call.url.includes("?") ? "&" : "?"}t=${encodeURIComponent(call.token)}`
    return (
      <div className="flex flex-col gap-3">
        <PageTitle
          actions={
            <Button variant="outline" size="sm" onClick={end}>
              Leave class
            </Button>
          }
        >
          {d.title}
        </PageTitle>
        {call.provider === "daily" ? (
          <iframe
            src={src}
            title="Class video"
            allow="camera; microphone; fullscreen; display-capture; autoplay"
            className="h-[75vh] w-full rounded-lg border bg-black"
          />
        ) : (
          <Alert>
            <AlertDescription>
              Video is not set up for live classes yet, so this class has no
              call to join. Your attendance has been recorded.
            </AlertDescription>
          </Alert>
        )}
      </div>
    )
  }

  return (
    <div className="flex max-w-2xl flex-col gap-4">
      <PageTitle
        actions={<LinkButton href="/learn/classes">My classes</LinkButton>}
      >
        {d.title}
      </PageTitle>
      <Section>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <StatusBadge status={d.status} />
          <span>
            {istDate(d.startTime)}, {d.durationMinutes} min with {d.teacherName}
          </span>
        </div>
        {d.status === "scheduled" && !open && now < opensAt && (
          <p className="text-sm text-muted-foreground">
            The class opens at {istDate(d.joinWindow.opensAt)}, 10 minutes
            before it starts. Keep this page open.
          </p>
        )}
        {d.status === "scheduled" && now > closesAt && (
          <p className="text-sm text-muted-foreground">
            The time to join this class has passed.
          </p>
        )}
        {open && (
          <>
            <p className="text-sm text-muted-foreground">
              Allow camera and microphone when your browser asks.
            </p>
            <Button
              className="self-start"
              disabled={action.busy}
              onClick={join}
            >
              {action.busy ? "Joining..." : "Join class"}
            </Button>
          </>
        )}
        <ErrorText>{action.error}</ErrorText>
      </Section>
    </div>
  )
}
