"use client"

import { useState } from "react"
import { teacherApi } from "@/lib/client"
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
  Textarea,
  useAction,
  useLoad,
} from "@/components/dash"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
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
  ItemGroup,
  ItemTitle,
} from "@/components/ui/item"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { toast } from "@/components/ui/toast"
import { OtpInput, csv, postWithDates } from "./_kit"

type Social = {
  facebook?: string
  twitter?: string
  linkedin?: string
  instagram?: string
  youtube?: string
  telegram?: string
}

type User = {
  id: number
  email: string | null
  displayName: string
  avatarUrl: string | null
  avatarFileId?: string | null
  bio?: string | null
  websiteUrl?: string | null
  mobileNumber?: string | null
  mobileVerified?: boolean
  emailVerified?: boolean
  publicEmail?: string | null
  publicPhone?: string | null
  socialLinks?: Social | null
  awardsCertificates?: { title: string; description?: string }[] | null
  languages?: string[] | null
  location?: string | null
  expertiseAreas?: unknown[] | null
  responseTime?: string | null
  tagline?: string | null
  slug?: string | null
  academyName?: string | null
  teacherRole?: "owner" | "manager"
}

const SOCIAL_KEYS = [
  "facebook",
  "twitter",
  "linkedin",
  "instagram",
  "youtube",
  "telegram",
] as const

function ProfileForm({ user, onSaved }: { user: User; onSaved: () => void }) {
  const [f, setF] = useState(() => ({
    displayName: user.displayName ?? "",
    academyName: user.academyName ?? "",
    tagline: user.tagline ?? "",
    bio: user.bio ?? "",
    location: user.location ?? "",
    languages: (user.languages ?? []).join(", "),
    expertiseAreas: (user.expertiseAreas ?? [])
      .map((a) =>
        typeof a === "string"
          ? a
          : ((a as { examName?: string })?.examName ?? "")
      )
      .filter(Boolean)
      .join(", "),
    responseTime: user.responseTime ?? "",
    websiteUrl: user.websiteUrl ?? "",
    publicEmail: user.publicEmail ?? "",
    publicPhone: user.publicPhone ?? "",
    avatarUrl: user.avatarUrl ?? "",
    avatarFileId: user.avatarFileId ?? "",
    social: { ...(user.socialLinks ?? {}) } as Social,
    awards: (user.awardsCertificates ?? []).map((a) => ({
      title: a.title ?? "",
      description: a.description ?? "",
    })),
  }))
  const { busy, error, run } = useAction()
  const set = (patch: Partial<typeof f>) => setF((p) => ({ ...p, ...patch }))
  const isManager = user.teacherRole === "manager"

  async function save(e: React.FormEvent) {
    e.preventDefault()
    const social: Social = {}
    for (const k of SOCIAL_KEYS) social[k] = f.social[k]?.trim() ?? ""
    const res = await run(() =>
      teacherApi("teacher/profile/update", {
        displayName: f.displayName.trim(),
        academyName: f.academyName.trim(),
        tagline: f.tagline.trim() || null,
        bio: f.bio,
        location: f.location.trim() || null,
        languages: csv(f.languages),
        expertiseAreas: csv(f.expertiseAreas),
        responseTime: f.responseTime.trim() || null,
        websiteUrl: f.websiteUrl.trim() || null,
        publicEmail: f.publicEmail.trim() || null,
        publicPhone: f.publicPhone.trim() || null,
        avatarUrl: f.avatarUrl,
        avatarFileId: f.avatarFileId,
        socialLinks: social,
        awardsCertificates: f.awards
          .filter((a) => a.title.trim())
          .map((a) => ({
            title: a.title.trim(),
            description: a.description.trim() || undefined,
          })),
      })
    )
    if (res) {
      toast.add({ title: "Profile saved" })
      onSaved()
    }
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-4">
      {isManager && (
        <ErrorText>
          Only the account owner can edit the public profile. You are signed in
          as a team manager.
        </ErrorText>
      )}
      <Section title="Photo and name">
        <div className="flex items-center gap-4">
          <Avatar className="size-16">
            {f.avatarUrl && <AvatarImage src={f.avatarUrl} alt="" />}
            <AvatarFallback>
              {f.displayName.slice(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="flex flex-col gap-2">
            <FileInput
              folder="avatars/teacher"
              accept=".jpg,.jpeg,.png"
              label="Upload photo"
              onUploaded={(u) =>
                set({ avatarUrl: u.publicUrl, avatarFileId: u.key })
              }
            />
            {f.avatarUrl && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => set({ avatarUrl: "", avatarFileId: "" })}
              >
                Remove photo
              </Button>
            )}
          </div>
        </div>
        <Field label="Display name">
          <Input
            value={f.displayName}
            onChange={(e) => set({ displayName: e.target.value })}
            required
          />
        </Field>
        <Field label="Academy name" hint="Up to 100 characters.">
          <Input
            value={f.academyName}
            maxLength={100}
            onChange={(e) => set({ academyName: e.target.value })}
          />
        </Field>
        <Field label="Tagline">
          <Input
            value={f.tagline}
            onChange={(e) => set({ tagline: e.target.value })}
          />
        </Field>
        <Field
          label="Profile URL slug"
          hint="This site is tied to your slug, so it cannot be changed here. Change it on Testkart, then update this site's settings."
        >
          <Input value={user.slug ?? ""} disabled />
        </Field>
      </Section>

      <Section title="About">
        <Field label="Bio">
          <Textarea
            rows={6}
            value={f.bio}
            onChange={(e) => set({ bio: e.target.value })}
          />
        </Field>
        <Field label="Location">
          <Input
            value={f.location}
            onChange={(e) => set({ location: e.target.value })}
          />
        </Field>
        <Field label="Languages" hint="Comma separated.">
          <Input
            value={f.languages}
            onChange={(e) => set({ languages: e.target.value })}
          />
        </Field>
        <Field label="Expertise areas" hint="Comma separated exam names.">
          <Input
            value={f.expertiseAreas}
            onChange={(e) => set({ expertiseAreas: e.target.value })}
          />
        </Field>
        <Field label="Usual response time">
          <Input
            value={f.responseTime}
            onChange={(e) => set({ responseTime: e.target.value })}
          />
        </Field>
      </Section>

      <Section title="Contact and links">
        <Field label="Website">
          <Input
            value={f.websiteUrl}
            onChange={(e) => set({ websiteUrl: e.target.value })}
          />
        </Field>
        <Field label="Public email">
          <Input
            type="email"
            value={f.publicEmail}
            onChange={(e) => set({ publicEmail: e.target.value })}
          />
        </Field>
        <Field label="Public phone">
          <Input
            value={f.publicPhone}
            onChange={(e) => set({ publicPhone: e.target.value })}
          />
        </Field>
        {SOCIAL_KEYS.map((k) => (
          <Field key={k} label={k[0].toUpperCase() + k.slice(1)}>
            <Input
              value={f.social[k] ?? ""}
              onChange={(e) =>
                set({ social: { ...f.social, [k]: e.target.value } })
              }
            />
          </Field>
        ))}
      </Section>

      <Section title="Awards and certificates">
        {f.awards.map((a, i) => (
          <div key={i} className="flex flex-wrap items-end gap-2">
            <div className="min-w-48 flex-1">
              <Field label="Title">
                <Input
                  value={a.title}
                  onChange={(e) =>
                    set({
                      awards: f.awards.map((x, j) =>
                        j === i ? { ...x, title: e.target.value } : x
                      ),
                    })
                  }
                />
              </Field>
            </div>
            <div className="min-w-48 flex-1">
              <Field label="Description">
                <Input
                  value={a.description}
                  onChange={(e) =>
                    set({
                      awards: f.awards.map((x, j) =>
                        j === i ? { ...x, description: e.target.value } : x
                      ),
                    })
                  }
                />
              </Field>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                set({ awards: f.awards.filter((_, j) => j !== i) })
              }
            >
              Remove
            </Button>
          </div>
        ))}
        <div>
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              set({ awards: [...f.awards, { title: "", description: "" }] })
            }
          >
            Add award
          </Button>
        </div>
      </Section>

      <ErrorText>{error}</ErrorText>
      <div>
        <Button type="submit" disabled={busy || isManager}>
          {busy ? "Saving..." : "Save profile"}
        </Button>
      </div>
    </form>
  )
}

function VerifyBlock({
  kind,
  current,
  verified,
  onDone,
}: {
  kind: "mobile" | "email"
  current: string | null | undefined
  verified?: boolean
  onDone: () => void
}) {
  const [value, setValue] = useState("")
  const [code, setCode] = useState("")
  const [sent, setSent] = useState(false)
  const { busy, error, run } = useAction()
  const isMobile = kind === "mobile"
  const codeLength = isMobile ? 4 : 6

  async function send() {
    const res = await run(() =>
      isMobile
        ? teacherApi("auth/send_otp", { mobileNumber: value.trim() })
        : teacherApi("auth/send-email-otp", { email: value.trim() })
    )
    if (res) {
      setSent(true)
      setCode("")
    }
  }

  async function verify() {
    const res = await run(() =>
      isMobile
        ? teacherApi("auth/verify_otp", {
            mobileNumber: value.trim(),
            otpCode: code,
          })
        : teacherApi("auth/verify-email-otp", {
            email: value.trim(),
            otpCode: code,
          })
    )
    if (res) {
      toast.add({ title: isMobile ? "Mobile verified" : "Email verified" })
      setSent(false)
      setValue("")
      setCode("")
      onDone()
    }
  }

  return (
    <Section title={isMobile ? "Mobile number" : "Email"}>
      <p className="flex items-center gap-2 text-sm">
        {current || "Not added"}
        {current && (
          <Badge variant={verified ? "default" : "secondary"}>
            {verified ? "Verified" : "Not verified"}
          </Badge>
        )}
      </p>
      <Field
        label={
          isMobile ? "New or current mobile number" : "New or current email"
        }
        hint={
          isMobile
            ? "10-digit Indian mobile number. A 4-digit code is sent by SMS."
            : "A 6-digit code is sent to this address."
        }
      >
        <Input
          type={isMobile ? "tel" : "email"}
          value={value}
          disabled={sent}
          onChange={(e) => setValue(e.target.value)}
        />
      </Field>
      {sent ? (
        <div className="flex flex-col gap-3">
          <Field label="Code">
            <OtpInput length={codeLength} value={code} onChange={setCode} />
          </Field>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              disabled={busy || code.length !== codeLength}
              onClick={verify}
            >
              Verify
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={send}
            >
              Resend code
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setSent(false)
                setCode("")
              }}
            >
              Change {isMobile ? "number" : "email"}
            </Button>
          </div>
        </div>
      ) : (
        <div>
          <Button type="button" disabled={busy || !value.trim()} onClick={send}>
            Send code
          </Button>
        </div>
      )}
      <ErrorText>{error}</ErrorText>
    </Section>
  )
}

type Experience = {
  id: number
  companyName: string
  position: string
  startDate: string
  endDate: string | null
  isCurrent: boolean | null
  description: string | null
  location: string | null
}

const blankExp = {
  companyName: "",
  position: "",
  startDate: "",
  endDate: "",
  isCurrent: false,
  description: "",
  location: "",
}

function ExperienceDialog({
  item,
  onSaved,
}: {
  item?: Experience
  onSaved: () => void
}) {
  const [open, setOpen] = useState(false)
  const [f, setF] = useState(blankExp)
  const { busy, error, run, setError } = useAction()

  function openWith(o: boolean) {
    setOpen(o)
    if (!o) return
    setError(null)
    setF(
      item
        ? {
            companyName: item.companyName,
            position: item.position,
            startDate: String(item.startDate ?? "").slice(0, 10),
            endDate: item.endDate ? String(item.endDate).slice(0, 10) : "",
            isCurrent: !!item.isCurrent,
            description: item.description ?? "",
            location: item.location ?? "",
          }
        : blankExp
    )
  }

  async function save(e: React.FormEvent) {
    e.preventDefault()
    if (!f.isCurrent && !f.endDate) {
      setError("Pick an end date, or tick that you still work here.")
      return
    }
    const body = {
      ...(item ? { id: item.id } : {}),
      companyName: f.companyName.trim(),
      position: f.position.trim(),
      startDate: f.startDate,
      endDate: f.isCurrent ? null : f.endDate,
      isCurrent: f.isCurrent,
      description: f.description.trim() || null,
      location: f.location.trim() || null,
    }
    const res = await run(() =>
      postWithDates(
        item
          ? "teacher/work-experiences/update"
          : "teacher/work-experiences/create",
        body,
        ["startDate", "endDate"]
      )
    )
    if (res) {
      setOpen(false)
      toast.add({ title: item ? "Experience updated" : "Experience added" })
      onSaved()
    }
  }

  return (
    <Dialog open={open} onOpenChange={openWith}>
      <DialogTrigger
        render={<Button variant={item ? "outline" : "default"} size="sm" />}
      >
        {item ? "Edit" : "Add experience"}
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={save} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>
              {item ? "Edit experience" : "Add experience"}
            </DialogTitle>
          </DialogHeader>
          <Field label="School or institute">
            <Input
              required
              value={f.companyName}
              onChange={(e) => setF({ ...f, companyName: e.target.value })}
            />
          </Field>
          <Field label="Role">
            <Input
              required
              value={f.position}
              onChange={(e) => setF({ ...f, position: e.target.value })}
            />
          </Field>
          <Field label="Start date">
            <Input
              type="date"
              required
              value={f.startDate}
              onChange={(e) => setF({ ...f, startDate: e.target.value })}
            />
          </Field>
          <Checkbox
            label="I still work here"
            checked={f.isCurrent}
            onCheckedChange={(v) => setF({ ...f, isCurrent: v })}
          />
          {!f.isCurrent && (
            <Field label="End date">
              <Input
                type="date"
                value={f.endDate}
                onChange={(e) => setF({ ...f, endDate: e.target.value })}
              />
            </Field>
          )}
          <Field label="Location">
            <Input
              value={f.location}
              onChange={(e) => setF({ ...f, location: e.target.value })}
            />
          </Field>
          <Field label="Description">
            <Textarea
              value={f.description}
              onChange={(e) => setF({ ...f, description: e.target.value })}
            />
          </Field>
          <ErrorText>{error}</ErrorText>
          <DialogFooter>
            <Button type="submit" disabled={busy}>
              {busy ? "Saving..." : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function Experiences() {
  const { data, error, loading, reload } = useLoad(
    () => teacherApi<Experience[]>("teacher/work-experiences/list"),
    []
  )
  const del = useAction()

  async function remove(id: number) {
    const res = await del.run(() =>
      teacherApi("teacher/work-experiences/delete", { id })
    )
    if (res) {
      toast.add({ title: "Experience removed" })
      reload()
    }
  }

  return (
    <Section title="Work experience">
      <div>
        <ExperienceDialog onSaved={reload} />
      </div>
      <ErrorText>{error || del.error}</ErrorText>
      {loading ? (
        <Loading />
      ) : !data?.length ? (
        <p className="text-sm text-muted-foreground">Nothing added yet.</p>
      ) : (
        <ItemGroup className="gap-2">
          {data.map((x) => (
            <Item key={x.id} variant="outline">
              <ItemContent>
                <ItemTitle>
                  {x.position} - {x.companyName}
                </ItemTitle>
                <ItemDescription>
                  {String(x.startDate).slice(0, 10)} to{" "}
                  {x.isCurrent
                    ? "present"
                    : x.endDate
                      ? String(x.endDate).slice(0, 10)
                      : "-"}
                  {x.location ? ` - ${x.location}` : ""}
                </ItemDescription>
                {x.description && (
                  <p className="text-sm whitespace-pre-line">{x.description}</p>
                )}
              </ItemContent>
              <ItemActions>
                <ExperienceDialog item={x} onSaved={reload} />
                <ConfirmButton
                  disabled={del.busy}
                  message="Remove this experience from your profile?"
                  onConfirm={() => remove(x.id)}
                >
                  Delete
                </ConfirmButton>
              </ItemActions>
            </Item>
          ))}
        </ItemGroup>
      )}
    </Section>
  )
}

export default function ProfilePage() {
  const { data, error, loading, reload } = useLoad(
    () => teacherApi<{ user?: User }>("auth/session"),
    []
  )
  const user = data?.user

  return (
    <div>
      <PageTitle
        actions={
          <LinkButton href="/dashboard/profile/organization">
            Organisations
          </LinkButton>
        }
      >
        Profile
      </PageTitle>
      <ErrorText>{error}</ErrorText>
      {loading && !user ? (
        <Loading />
      ) : user ? (
        <Tabs defaultValue="details">
          <TabsList>
            <TabsTrigger value="details">Public profile</TabsTrigger>
            <TabsTrigger value="experience">Experience</TabsTrigger>
            <TabsTrigger value="signin">Sign-in details</TabsTrigger>
          </TabsList>
          <TabsContent value="details">
            <ProfileForm key={user.id} user={user} onSaved={reload} />
          </TabsContent>
          <TabsContent value="experience">
            <Experiences />
          </TabsContent>
          <TabsContent value="signin">
            <p className="mb-4 text-sm text-muted-foreground">
              The email and mobile number you sign in with. Neither appears on
              your public profile.
            </p>
            <VerifyBlock
              kind="mobile"
              current={user.mobileNumber}
              verified={user.mobileVerified}
              onDone={reload}
            />
            <VerifyBlock
              kind="email"
              current={user.email}
              verified={user.emailVerified}
              onDone={reload}
            />
          </TabsContent>
        </Tabs>
      ) : null}
    </div>
  )
}
