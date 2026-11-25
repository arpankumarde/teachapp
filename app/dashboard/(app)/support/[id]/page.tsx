"use client"

import { useState } from "react"
import { useParams, useSearchParams } from "next/navigation"
import { qs, teacherApi } from "@/lib/client"
import {
  Button,
  ErrorText,
  Field,
  LinkButton,
  Loading,
  PageTitle,
  Section,
  Textarea,
  date,
  useAction,
  useLoad,
} from "@/components/dash"
import { Bubble, BubbleContent } from "@/components/ui/bubble"
import {
  Message,
  MessageContent,
  MessageFooter,
  MessageGroup,
  MessageHeader,
} from "@/components/ui/message"
import { toast } from "@/components/ui/toast"
import { AttachmentLinks, AttachmentPicker, type Attachment } from "../_attach"

type Msg = {
  id: number
  messageText: string
  senderType: string
  createdAt: string
  attachments: Attachment[]
}

export default function SupportThreadPage() {
  const { id } = useParams<{ id: string }>()
  const subject = useSearchParams().get("s")
  const threadId = Number(id)
  const { data, error, loading, reload } = useLoad(
    () =>
      teacherApi<Msg[]>("teacher/support/thread/messages" + qs({ threadId })),
    [threadId]
  )
  const [text, setText] = useState("")
  const [files, setFiles] = useState<Attachment[]>([])
  const { busy, error: sendError, run } = useAction()

  async function reply(e: React.FormEvent) {
    e.preventDefault()
    const res = await run(() =>
      teacherApi("teacher/support/thread/reply", {
        threadId,
        message: text.trim(),
        attachments: files.length ? files : undefined,
      })
    )
    if (res) {
      setText("")
      setFiles([])
      toast.add({ title: "Reply sent" })
      reload()
    }
  }

  return (
    <div>
      <PageTitle
        actions={
          <LinkButton href="/dashboard/support">All requests</LinkButton>
        }
      >
        {subject || `Support request #${id}`}
      </PageTitle>
      <ErrorText>{error}</ErrorText>
      <Section>
        {loading && !data ? (
          <Loading />
        ) : (
          <MessageGroup className="flex flex-col gap-4">
            {(data ?? []).map((m) => {
              const mine = m.senderType !== "admin"
              return (
                <Message key={m.id} align={mine ? "end" : "start"}>
                  <MessageContent>
                    <MessageHeader>
                      {mine ? "You" : "Testkart support"} - {date(m.createdAt)}
                    </MessageHeader>
                    {m.messageText && (
                      <Bubble variant={mine ? "default" : "muted"}>
                        <BubbleContent className="whitespace-pre-line">
                          {m.messageText}
                        </BubbleContent>
                      </Bubble>
                    )}
                    {m.attachments?.length > 0 && (
                      <MessageFooter>
                        <AttachmentLinks items={m.attachments} />
                      </MessageFooter>
                    )}
                  </MessageContent>
                </Message>
              )
            })}
          </MessageGroup>
        )}
      </Section>
      <Section title="Reply">
        <form onSubmit={reply} className="flex flex-col gap-3">
          <Field label="Message">
            <Textarea
              rows={4}
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </Field>
          <Field label="Attachments" hint="Up to 5 files, 4 MB each.">
            <AttachmentPicker value={files} onChange={setFiles} />
          </Field>
          <ErrorText>{sendError}</ErrorText>
          <div>
            <Button
              type="submit"
              disabled={busy || (!text.trim() && files.length === 0)}
            >
              {busy ? "Sending..." : "Send reply"}
            </Button>
          </div>
        </form>
      </Section>
    </div>
  )
}
