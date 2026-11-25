"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { qs, teacherApi } from "@/lib/client"
import {
  Button,
  ErrorText,
  Field,
  Input,
  LinkButton,
  Loading,
  PageTitle,
  Section,
  Table,
  Textarea,
  date,
  useAction,
  useLoad,
} from "@/components/dash"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { toast } from "@/components/ui/toast"
import { Pager, StatusBadge } from "../profile/_kit"
import { AttachmentPicker, type Attachment } from "./_attach"

type Thread = {
  id: number
  subject: string
  status: string
  createdAt: string
  lastMessageAt: string
  unreadCount: number
}

const LIMIT = 20

function NewThreadDialog() {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [subject, setSubject] = useState("")
  const [message, setMessage] = useState("")
  const [files, setFiles] = useState<Attachment[]>([])
  const { busy, error, run } = useAction()

  async function create(e: React.FormEvent) {
    e.preventDefault()
    const res = await run(() =>
      teacherApi<Thread>("teacher/support/thread/create", {
        subject: subject.trim(),
        message: message.trim(),
        attachments: files.length ? files : undefined,
      })
    )
    if (res) {
      toast.add({ title: "Message sent to support" })
      setOpen(false)
      router.push(`/dashboard/support/${res.id}`)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button />}>New request</DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={create} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>Contact support</DialogTitle>
            <DialogDescription>
              The Testkart team usually replies within a working day.
            </DialogDescription>
          </DialogHeader>
          <Field label="Subject">
            <Input
              required
              maxLength={255}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            />
          </Field>
          <Field label="Message">
            <Textarea
              required
              rows={6}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
          </Field>
          <Field
            label="Attachments"
            hint="Up to 5 files, 4 MB each: images, PDF, Office, CSV or text."
          >
            <AttachmentPicker value={files} onChange={setFiles} />
          </Field>
          <ErrorText>{error}</ErrorText>
          <DialogFooter>
            <Button type="submit" disabled={busy}>
              {busy ? "Sending..." : "Send"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default function SupportPage() {
  const [page, setPage] = useState(1)
  const { data, error, loading } = useLoad(
    () =>
      teacherApi<{ threads: Thread[]; totalCount: number }>(
        "teacher/support/threads" + qs({ page, limit: LIMIT })
      ),
    [page]
  )

  return (
    <div>
      <PageTitle actions={<NewThreadDialog />}>Support</PageTitle>
      <ErrorText>{error}</ErrorText>
      <Section>
        {loading && !data ? (
          <Loading />
        ) : (
          data && (
            <>
              <Table
                rows={data.threads}
                rowKey={(t) => t.id}
                empty="No support requests yet."
                columns={[
                  {
                    label: "Subject",
                    render: (t) => (
                      <span className="flex items-center gap-2">
                        {t.subject}
                        {t.unreadCount > 0 && (
                          <Badge>{t.unreadCount} new</Badge>
                        )}
                      </span>
                    ),
                  },
                  {
                    label: "Status",
                    render: (t) => <StatusBadge status={t.status} />,
                  },
                  { label: "Opened", render: (t) => date(t.createdAt) },
                  {
                    label: "Last message",
                    render: (t) => date(t.lastMessageAt),
                  },
                  {
                    label: "",
                    render: (t) => (
                      <LinkButton
                        href={`/dashboard/support/${t.id}${qs({ s: t.subject })}`}
                      >
                        Open
                      </LinkButton>
                    ),
                  },
                ]}
              />
              <Pager
                page={page}
                total={data.totalCount}
                limit={LIMIT}
                onPage={setPage}
              />
            </>
          )
        )}
      </Section>
    </div>
  )
}
