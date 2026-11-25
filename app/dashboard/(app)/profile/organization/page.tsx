"use client"

import { useState } from "react"
import { qs, teacherApi } from "@/lib/client"
import {
  Button,
  ConfirmButton,
  ErrorText,
  Field,
  Input,
  LinkButton,
  Loading,
  PageTitle,
  Section,
  Select,
  Table,
  Textarea,
  date,
  useAction,
  useLoad,
} from "@/components/dash"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Label } from "@/components/ui/label"
import { toast } from "@/components/ui/toast"
import { ORG_TYPES, StatusBadge } from "../_kit"

type MyOrg = {
  id: string
  name: string
  slug: string
  orgType: string
  logoUrl: string | null
  isCreator: boolean
  membershipStatus: "pending" | "approved" | "rejected"
  teacherCount: number
  pendingRequestCount: number
}

type PendingRequest = {
  membershipId: number
  organizationId: string
  organizationName: string
  teacherId: number
  teacherName: string
  teacherAvatarUrl: string | null
  requestedAt: string
}

type SearchResult = {
  id: string
  name: string
  slug: string
  orgType: string
  location: string | null
  teacherCount: number
  membershipStatus: "pending" | "approved" | "rejected" | null
}

type ClaimOptions = {
  organizationName: string
  claimStatus: "unclaimed" | "pending_verification" | "claimed"
  canClaim: boolean
  options: { method: "phone" | "email"; value: string; masked: string }[]
}

function CreateOrgDialog({ onCreated }: { onCreated: () => void }) {
  const [open, setOpen] = useState(false)
  const [f, setF] = useState({
    name: "",
    orgType: "coaching",
    description: "",
    location: "",
    websiteUrl: "",
  })
  const { busy, error, run } = useAction()

  async function create(e: React.FormEvent) {
    e.preventDefault()
    const res = await run(() =>
      teacherApi("teacher/organizations/create", {
        name: f.name.trim(),
        orgType: f.orgType,
        description: f.description.trim() || undefined,
        location: f.location.trim() || undefined,
        websiteUrl: f.websiteUrl.trim() || undefined,
      })
    )
    if (res) {
      setOpen(false)
      toast.add({ title: "Organisation created", description: f.name })
      onCreated()
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button />}>New organisation</DialogTrigger>
      <DialogContent>
        <form onSubmit={create} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>New organisation page</DialogTitle>
            <DialogDescription>
              A page for your institute that other teachers can join.
            </DialogDescription>
          </DialogHeader>
          <Field label="Name">
            <Input
              required
              minLength={2}
              maxLength={120}
              value={f.name}
              onChange={(e) => setF({ ...f, name: e.target.value })}
            />
          </Field>
          <Field label="Type">
            <Select
              options={ORG_TYPES}
              value={f.orgType}
              onChange={(e) => setF({ ...f, orgType: e.target.value })}
            />
          </Field>
          <Field label="Description">
            <Textarea
              value={f.description}
              maxLength={2000}
              onChange={(e) => setF({ ...f, description: e.target.value })}
            />
          </Field>
          <Field label="Location">
            <Input
              value={f.location}
              onChange={(e) => setF({ ...f, location: e.target.value })}
            />
          </Field>
          <Field label="Website">
            <Input
              value={f.websiteUrl}
              onChange={(e) => setF({ ...f, websiteUrl: e.target.value })}
            />
          </Field>
          <ErrorText>{error}</ErrorText>
          <DialogFooter>
            <Button type="submit" disabled={busy}>
              {busy ? "Creating..." : "Create"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function ClaimDialog({
  org,
  onDone,
}: {
  org: { id: string; name: string }
  onDone: () => void
}) {
  const [open, setOpen] = useState(false)
  const [opts, setOpts] = useState<ClaimOptions | null>(null)
  const [choice, setChoice] = useState("")
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [code, setCode] = useState("")
  const { busy, error, run, setError } = useAction()

  async function openWith(o: boolean) {
    setOpen(o)
    if (!o) return
    setOpts(null)
    setSentTo(null)
    setCode("")
    setChoice("")
    setError(null)
    const res = await run(() =>
      teacherApi<ClaimOptions>(
        "teacher/organizations/claim/options" + qs({ organizationId: org.id })
      )
    )
    if (res) {
      setOpts(res)
      if (res.options[0]) setChoice(String(0))
    }
  }

  async function start() {
    const opt = opts?.options[Number(choice)]
    if (!opt) return
    const res = await run(() =>
      teacherApi<{ maskedDestination: string; expiresInMinutes: number }>(
        "teacher/organizations/claim/start",
        { organizationId: org.id, method: opt.method, contactValue: opt.value }
      )
    )
    if (res)
      setSentTo(
        `${res.maskedDestination} (expires in ${res.expiresInMinutes} min)`
      )
  }

  async function verify() {
    const res = await run(() =>
      teacherApi("teacher/organizations/claim/verify", {
        organizationId: org.id,
        code: code.trim(),
      })
    )
    if (res) {
      setOpen(false)
      toast.add({ title: "Organisation claimed", description: org.name })
      onDone()
    }
  }

  return (
    <Dialog open={open} onOpenChange={openWith}>
      <DialogTrigger render={<Button variant="outline" size="sm" />}>
        Claim
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Claim {org.name}</DialogTitle>
          <DialogDescription>
            Prove you run this institute with a code sent to its listed contact.
          </DialogDescription>
        </DialogHeader>
        {!opts && busy && <Loading />}
        {opts && !opts.canClaim && (
          <p className="text-sm">
            This page cannot be claimed right now (status:{" "}
            {opts.claimStatus.replace(/_/g, " ")}).
          </p>
        )}
        {opts?.canClaim && opts.options.length === 0 && (
          <p className="text-sm">
            This listing has no contact to verify. Contact support to claim it.
          </p>
        )}
        {opts?.canClaim && opts.options.length > 0 && !sentTo && (
          <div className="flex flex-col gap-3">
            <RadioGroup
              value={choice}
              onValueChange={(v) => setChoice(String(v))}
            >
              {opts.options.map((o, i) => (
                <div key={i} className="flex items-center gap-2">
                  <RadioGroupItem value={String(i)} id={`claim-${i}`} />
                  <Label htmlFor={`claim-${i}`}>
                    {o.method === "phone" ? "SMS to" : "Email to"} {o.masked}
                  </Label>
                </div>
              ))}
            </RadioGroup>
            <div>
              <Button disabled={busy || choice === ""} onClick={start}>
                Send code
              </Button>
            </div>
          </div>
        )}
        {sentTo && (
          <div className="flex flex-col gap-3">
            <p className="text-sm">Code sent to {sentTo}.</p>
            <Field label="Code" hint="4 to 10 characters.">
              <Input value={code} onChange={(e) => setCode(e.target.value)} />
            </Field>
            <div className="flex gap-2">
              <Button
                disabled={busy || code.trim().length < 4}
                onClick={verify}
              >
                Verify and claim
              </Button>
              <Button variant="outline" disabled={busy} onClick={start}>
                Resend
              </Button>
            </div>
          </div>
        )}
        <ErrorText>{error}</ErrorText>
      </DialogContent>
    </Dialog>
  )
}

function SearchOrgs({ onChanged }: { onChanged: () => void }) {
  const [q, setQ] = useState("")
  const [results, setResults] = useState<SearchResult[] | null>(null)
  const { busy, error, run } = useAction()
  const join = useAction()

  async function search(e: React.FormEvent) {
    e.preventDefault()
    if (!q.trim()) return
    const res = await run(() =>
      teacherApi<{ results: SearchResult[] }>(
        "teacher/organizations/search" + qs({ q: q.trim() })
      )
    )
    if (res) setResults(res.results)
  }

  async function requestJoin(r: SearchResult) {
    const res = await join.run(() =>
      teacherApi<{ status: "pending" | "approved" }>(
        "teacher/organizations/join-request",
        { organizationId: r.id }
      )
    )
    if (res) {
      toast.add({
        title: res.status === "approved" ? "Joined" : "Request sent",
        description: r.name,
      })
      setResults(
        (prev) =>
          prev?.map((x) =>
            x.id === r.id ? { ...x, membershipStatus: res.status } : x
          ) ?? null
      )
      onChanged()
    }
  }

  return (
    <Section title="Find and join an organisation">
      <form onSubmit={search} className="flex gap-2">
        <Input
          placeholder="Search by name"
          value={q}
          maxLength={120}
          onChange={(e) => setQ(e.target.value)}
        />
        <Button type="submit" disabled={busy || !q.trim()}>
          Search
        </Button>
      </form>
      <ErrorText>{error || join.error}</ErrorText>
      {results && (
        <Table
          rows={results}
          rowKey={(r) => r.id}
          empty="No organisations match."
          columns={[
            { label: "Name", render: (r) => r.name },
            {
              label: "Type",
              render: (r) =>
                ORG_TYPES.find((t) => t.value === r.orgType)?.label ??
                r.orgType,
            },
            { label: "Location", render: (r) => r.location ?? "-" },
            { label: "Teachers", render: (r) => r.teacherCount },
            {
              label: "",
              render: (r) =>
                r.membershipStatus ? (
                  <StatusBadge status={r.membershipStatus} />
                ) : (
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      disabled={join.busy}
                      onClick={() => requestJoin(r)}
                    >
                      Request to join
                    </Button>
                    <ClaimDialog org={r} onDone={onChanged} />
                  </div>
                ),
            },
          ]}
        />
      )}
    </Section>
  )
}

export default function OrganizationsPage() {
  const { data, error, loading, reload } = useLoad(
    () =>
      teacherApi<{ organizations: MyOrg[]; pendingRequests: PendingRequest[] }>(
        "teacher/organizations/mine"
      ),
    []
  )
  const act = useAction()

  async function leave(o: MyOrg) {
    const res = await act.run(() =>
      teacherApi("teacher/organizations/leave", { organizationId: o.id })
    )
    if (res) {
      toast.add({ title: "Left organisation", description: o.name })
      reload()
    }
  }

  async function respond(r: PendingRequest, approve: boolean) {
    const res = await act.run(() =>
      teacherApi("teacher/organizations/respond-request", {
        membershipId: r.membershipId,
        approve,
      })
    )
    if (res) {
      toast.add({
        title: approve ? "Request approved" : "Request declined",
        description: r.teacherName,
      })
      reload()
    }
  }

  return (
    <div>
      <PageTitle
        actions={
          <>
            <LinkButton href="/dashboard/profile">Back to profile</LinkButton>
            <CreateOrgDialog onCreated={reload} />
          </>
        }
      >
        Organisations
      </PageTitle>
      <ErrorText>{error || act.error}</ErrorText>
      {loading && !data ? (
        <Loading />
      ) : (
        data && (
          <>
            <Section title="Your organisations">
              <Table
                rows={data.organizations}
                rowKey={(o) => o.id}
                empty="You are not part of any organisation yet."
                columns={[
                  { label: "Name", render: (o) => o.name },
                  {
                    label: "Type",
                    render: (o) =>
                      ORG_TYPES.find((t) => t.value === o.orgType)?.label ??
                      o.orgType,
                  },
                  {
                    label: "Role",
                    render: (o) => (o.isCreator ? "Creator" : "Member"),
                  },
                  {
                    label: "Status",
                    render: (o) => <StatusBadge status={o.membershipStatus} />,
                  },
                  { label: "Teachers", render: (o) => o.teacherCount },
                  {
                    label: "Pending",
                    render: (o) => (o.isCreator ? o.pendingRequestCount : "-"),
                  },
                  {
                    label: "",
                    render: (o) => (
                      <div className="flex flex-wrap gap-2">
                        {o.isCreator && (
                          <LinkButton
                            href={`/dashboard/profile/organization/${o.id}`}
                          >
                            Edit page
                          </LinkButton>
                        )}
                        {!o.isCreator && (
                          <ConfirmButton
                            disabled={act.busy}
                            message={`Leave ${o.name}?`}
                            onConfirm={() => leave(o)}
                          >
                            {o.membershipStatus === "pending"
                              ? "Withdraw"
                              : "Leave"}
                          </ConfirmButton>
                        )}
                      </div>
                    ),
                  },
                ]}
              />
            </Section>

            <Section title="Join requests">
              <Table
                rows={data.pendingRequests}
                rowKey={(r) => r.membershipId}
                empty="No teachers are waiting."
                columns={[
                  { label: "Teacher", render: (r) => r.teacherName },
                  { label: "Organisation", render: (r) => r.organizationName },
                  { label: "Requested", render: (r) => date(r.requestedAt) },
                  {
                    label: "",
                    render: (r) => (
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          disabled={act.busy}
                          onClick={() => respond(r, true)}
                        >
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={act.busy}
                          onClick={() => respond(r, false)}
                        >
                          Decline
                        </Button>
                      </div>
                    ),
                  },
                ]}
              />
            </Section>
          </>
        )
      )}
      <SearchOrgs onChanged={reload} />
    </div>
  )
}
