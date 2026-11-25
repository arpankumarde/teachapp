"use client"

import { useState } from "react"
import { CheckCircle2Icon, CircleIcon } from "lucide-react"
import { teacherApi } from "@/lib/client"
import {
  Button,
  ConfirmButton,
  ErrorText,
  Field,
  FileInput,
  Input,
  Section,
  date,
  useAction,
} from "@/components/dash"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import {
  Item,
  ItemContent,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item"
import { toast } from "@/components/ui/toast"
import { StatusBadge, type LiveStatus } from "./shared"

const STATUS_TEXT: Record<LiveStatus["status"], string> = {
  none: "Not applied. Finish the checklist and apply to teach live classes.",
  pending: "Your application is in review.",
  approved: "Approved. You can take 1:1 bookings and run live courses.",
  rejected: "Application rejected. Fix the issues and apply again.",
  revoked: "Live teaching was revoked. You can apply again.",
}

export function StatusSection({
  live,
  reload,
}: {
  live: LiveStatus
  reload: () => void
}) {
  const action = useAction()
  const [email, setEmail] = useState("")
  const [mobile, setMobile] = useState("")
  const canApply = ["none", "rejected", "revoked"].includes(live.status)
  const allDone = live.checklist.every((c) => c.done)
  const locked = live.status === "approved" || live.status === "pending"

  const run = async (fn: () => Promise<unknown>, done: string) => {
    const ok = await action.run(fn)
    if (ok) {
      toast.add({ title: done })
      reload()
    }
  }

  return (
    <>
      <Section title="Application">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={live.status} />
          <span className="text-sm">{STATUS_TEXT[live.status]}</span>
        </div>
        {live.decisionReason && (
          <Alert>
            <AlertTitle>Reason from the Testkart team</AlertTitle>
            <AlertDescription>{live.decisionReason}</AlertDescription>
          </Alert>
        )}
        <p className="text-xs text-muted-foreground">
          Applied {date(live.appliedAt)} - Decided {date(live.decidedAt)}
          {live.withdrawnAt ? ` - Withdrawn ${date(live.withdrawnAt)}` : ""}
        </p>
        {!live.isOwner && (
          <Alert>
            <AlertDescription>
              Only the account owner can apply or change the intro video.
            </AlertDescription>
          </Alert>
        )}

        <ItemGroup className="grid gap-2 sm:grid-cols-2">
          {live.checklist.map((c) => (
            <Item key={c.key} variant="outline" size="xs">
              <ItemMedia>
                {c.done ? (
                  <CheckCircle2Icon className="text-primary" />
                ) : (
                  <CircleIcon className="text-muted-foreground" />
                )}
              </ItemMedia>
              <ItemContent>
                <ItemTitle>{c.label}</ItemTitle>
              </ItemContent>
            </Item>
          ))}
        </ItemGroup>
        <p className="text-xs text-muted-foreground">
          Photo, headline, bio, subjects and languages are set on your profile
          page. Prices and weekly hours are on the Prices and hours tab.
        </p>

        <div className="flex flex-wrap gap-2">
          {canApply && live.isOwner && (
            <Button
              disabled={action.busy || !allDone}
              onClick={() =>
                run(
                  () => teacherApi("teacher/live-teaching/apply", {}),
                  "Application sent"
                )
              }
            >
              Apply to teach live
            </Button>
          )}
          {live.status === "pending" && live.isOwner && (
            <ConfirmButton
              disabled={action.busy}
              message="Withdraw your application? You can apply again later."
              onConfirm={() =>
                run(
                  () =>
                    teacherApi("teacher/live-teaching/withdraw", {
                      what: "application",
                    }),
                  "Application withdrawn"
                )
              }
            >
              Withdraw application
            </ConfirmButton>
          )}
        </div>
        {canApply && !allDone && (
          <p className="text-xs text-muted-foreground">
            Finish every checklist item to apply.
          </p>
        )}
        <ErrorText>{action.error}</ErrorText>
      </Section>

      {(!live.contact.email || !live.contact.mobileNumber) && (
        <Section title="Contact details">
          <p className="text-sm text-muted-foreground">
            The application needs both an email and a mobile number on your
            account.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            {!live.contact.email && (
              <Field label="Account email">
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </Field>
            )}
            {!live.contact.mobileNumber && (
              <Field label="Mobile number (10 digits)">
                <Input
                  inputMode="numeric"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                />
              </Field>
            )}
          </div>
          <div>
            <Button
              disabled={action.busy || (!email.trim() && !mobile.trim())}
              onClick={() =>
                run(
                  () =>
                    teacherApi("teacher/live-teaching/contact", {
                      ...(email.trim() ? { email: email.trim() } : {}),
                      ...(mobile.trim() ? { mobileNumber: mobile.trim() } : {}),
                    }),
                  "Contact details saved"
                )
              }
            >
              Save contact
            </Button>
          </div>
        </Section>
      )}

      <Section title="Intro video">
        {live.introVideoUrl ? (
          <video
            src={live.introVideoUrl}
            controls
            className="w-full max-w-md rounded-xl border"
          />
        ) : (
          <p className="text-sm text-muted-foreground">No intro video yet.</p>
        )}
        {live.pendingVideo && (
          <Alert>
            <AlertTitle>New video in review</AlertTitle>
            <AlertDescription>
              <span>
                Sent {date(live.pendingVideo.sentAt)}. Your current video stays
                on your profile until it is approved.{" "}
              </span>
              <a
                href={live.pendingVideo.url}
                target="_blank"
                rel="noopener noreferrer"
                className="underline"
              >
                View new video
              </a>
            </AlertDescription>
          </Alert>
        )}
        {live.pendingVideo && live.isOwner && (
          <div>
            <ConfirmButton
              disabled={action.busy}
              message="Withdraw the new video? Your current one stays."
              onConfirm={() =>
                run(
                  () =>
                    teacherApi("teacher/live-teaching/withdraw", {
                      what: "video",
                    }),
                  "New video withdrawn"
                )
              }
            >
              Withdraw new video
            </ConfirmButton>
          </div>
        )}
        {live.videoRejection && (
          <Alert variant="destructive">
            <AlertTitle>Replacement video turned down</AlertTitle>
            <AlertDescription>
              {live.videoRejection.reason ?? "No reason given."}
            </AlertDescription>
          </Alert>
        )}
        {live.isOwner && (
          <Field
            label={live.introVideoUrl ? "Replace video" : "Upload video"}
            hint="1 to 2 minutes, MP4, MOV or WebM, up to 200 MB."
          >
            <FileInput
              folder="teacher-intro-videos"
              accept="video/mp4,video/webm,video/quicktime"
              label="Intro video"
              onUploaded={(f) =>
                run(
                  () =>
                    teacherApi("teacher/live-teaching/video", {
                      introVideoUrl: f.publicUrl,
                      introVideoFileId: f.key,
                    }),
                  live.status === "approved"
                    ? "New video sent for review"
                    : "Intro video saved"
                )
              }
            />
          </Field>
        )}
        {live.isOwner && live.introVideoUrl && !locked && (
          <div>
            <ConfirmButton
              disabled={action.busy}
              message="Remove the intro video?"
              onConfirm={() =>
                run(
                  () =>
                    teacherApi("teacher/live-teaching/video", {
                      introVideoUrl: null,
                      introVideoFileId: null,
                    }),
                  "Intro video removed"
                )
              }
            >
              Remove video
            </ConfirmButton>
          </div>
        )}
      </Section>
    </>
  )
}
