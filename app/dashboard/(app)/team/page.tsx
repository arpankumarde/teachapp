"use client"

import { useState } from "react"
import { teacherApi } from "@/lib/client"
import {
  Button,
  ConfirmButton,
  ErrorText,
  Field,
  Input,
  Loading,
  PageTitle,
  Section,
  Table,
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
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "@/components/ui/item"
import { toast } from "@/components/ui/toast"
import { StatusBadge } from "../profile/_kit"

type Member = {
  id: number
  memberUserId: number
  displayName: string
  mobileNumber: string | null
  avatarUrl: string | null
  invitedPhone: string
  status: string
  role: string
  createdAt: string
}

type Academy = {
  id: number
  ownerName: string
  academyName: string | null
  ownerAvatarUrl: string | null
  createdAt: string
}

const MAX_MANAGERS = 2

function InviteDialog({
  disabled,
  onInvited,
}: {
  disabled: boolean
  onInvited: () => void
}) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState("")
  const [phone, setPhone] = useState("")
  const { busy, error, run, setError } = useAction()

  async function invite(e: React.FormEvent) {
    e.preventDefault()
    const res = await run(() =>
      teacherApi<{ status: "active" | "pending" }>("teacher/team/invite", {
        displayName: name.trim(),
        phone: phone.trim(),
      })
    )
    if (res) {
      setOpen(false)
      setName("")
      setPhone("")
      toast.add({
        title: res.status === "active" ? "Manager added" : "Invitation sent",
        description:
          res.status === "active"
            ? "They can sign in with this mobile number."
            : "They need to accept it from their own account.",
      })
      onInvited()
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o)
        if (o) setError(null)
      }}
    >
      <DialogTrigger render={<Button disabled={disabled} />}>
        Invite manager
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={invite} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>Invite a manager</DialogTitle>
            <DialogDescription>
              Managers sign in with their mobile number and can run your
              academy, except for the public profile and payouts.
            </DialogDescription>
          </DialogHeader>
          <Field label="Name">
            <Input
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </Field>
          <Field label="Mobile number" hint="10-digit Indian mobile number.">
            <Input
              required
              type="tel"
              pattern="[6-9][0-9]{9}"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </Field>
          <ErrorText>{error}</ErrorText>
          <DialogFooter>
            <Button type="submit" disabled={busy}>
              {busy ? "Inviting..." : "Invite"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default function TeamPage() {
  const me = useLoad(
    () =>
      teacherApi<{ membership: Academy | null; invitations: Academy[] }>(
        "teacher/team/me"
      ),
    []
  )
  const isManager = !!me.data?.membership
  const list = useLoad(
    () =>
      isManager
        ? Promise.resolve({ members: [] as Member[] })
        : teacherApi<{ members: Member[] }>("teacher/team/list"),
    [isManager]
  )
  const act = useAction()

  async function remove(m: Member) {
    const res = await act.run(() =>
      teacherApi("teacher/team/remove", { memberUserId: m.memberUserId })
    )
    if (res) {
      toast.add({ title: "Removed from team", description: m.displayName })
      list.reload()
    }
  }

  async function respond(inv: Academy, accept: boolean) {
    const res = await act.run(() =>
      teacherApi("teacher/team/respond", { invitationId: inv.id, accept })
    )
    if (res) {
      toast.add({
        title: accept ? "Invitation accepted" : "Invitation declined",
      })
      me.reload()
    }
  }

  async function leave() {
    const res = await act.run(() => teacherApi("teacher/team/leave", {}))
    if (res) {
      toast.add({ title: "You left the team" })
      me.reload()
    }
  }

  const members = list.data?.members ?? []
  const seats = members.filter(
    (m) => m.status === "active" || m.status === "pending"
  ).length

  return (
    <div>
      <PageTitle
        actions={
          !isManager && (
            <InviteDialog
              disabled={seats >= MAX_MANAGERS}
              onInvited={list.reload}
            />
          )
        }
      >
        Team
      </PageTitle>
      <ErrorText>{me.error || list.error || act.error}</ErrorText>
      {me.loading && !me.data ? (
        <Loading />
      ) : (
        <>
          {me.data?.membership && (
            <Section title="Academy you manage">
              <Item variant="outline">
                <ItemContent>
                  <ItemTitle>
                    {me.data.membership.academyName ||
                      me.data.membership.ownerName}
                  </ItemTitle>
                  <ItemDescription>
                    Owner: {me.data.membership.ownerName} - since{" "}
                    {date(me.data.membership.createdAt)}
                  </ItemDescription>
                </ItemContent>
                <ItemActions>
                  <ConfirmButton
                    disabled={act.busy}
                    message="Leave this team? You lose access to the academy."
                    onConfirm={leave}
                  >
                    Leave team
                  </ConfirmButton>
                </ItemActions>
              </Item>
            </Section>
          )}

          {!!me.data?.invitations.length && (
            <Section title="Invitations for you">
              {me.data.invitations.map((inv) => (
                <Item key={inv.id} variant="outline">
                  <ItemContent>
                    <ItemTitle>{inv.academyName || inv.ownerName}</ItemTitle>
                    <ItemDescription>
                      From {inv.ownerName} on {date(inv.createdAt)}
                    </ItemDescription>
                  </ItemContent>
                  <ItemActions>
                    <Button
                      size="sm"
                      disabled={act.busy}
                      onClick={() => respond(inv, true)}
                    >
                      Accept
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={act.busy}
                      onClick={() => respond(inv, false)}
                    >
                      Decline
                    </Button>
                  </ItemActions>
                </Item>
              ))}
            </Section>
          )}

          {!isManager && (
            <Section title={`Managers (${seats}/${MAX_MANAGERS})`}>
              {list.loading && !list.data ? (
                <Loading />
              ) : (
                <Table
                  rows={members}
                  rowKey={(m) => m.id}
                  empty="No managers yet."
                  columns={[
                    { label: "Name", render: (m) => m.displayName },
                    {
                      label: "Mobile",
                      render: (m) => m.mobileNumber || m.invitedPhone,
                    },
                    { label: "Role", render: (m) => m.role },
                    {
                      label: "Status",
                      render: (m) => <StatusBadge status={m.status} />,
                    },
                    { label: "Added", render: (m) => date(m.createdAt) },
                    {
                      label: "",
                      render: (m) => (
                        <ConfirmButton
                          disabled={act.busy}
                          message={`Remove ${m.displayName} from your team?`}
                          onConfirm={() => remove(m)}
                        >
                          Remove
                        </ConfirmButton>
                      ),
                    },
                  ]}
                />
              )}
            </Section>
          )}
        </>
      )}
    </div>
  )
}
