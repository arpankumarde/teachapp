"use client"

import { useState } from "react"
import { qs, teacherApi } from "@/lib/client"
import {
  Button,
  Checkbox,
  ErrorText,
  Field,
  Input,
  money,
  Select,
  useAction,
  useLoad,
} from "@/components/dash"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { toast } from "@/components/ui/toast"

export type SponsorType = "test" | "course" | "product" | "bundle"

export type CatalogItem = {
  id: number
  title: string
  price: number
  live: boolean
}

export type Catalog = Record<SponsorType, CatalogItem[]>

type TestRow = {
  id: number
  title: string
  price: number
  isFree: boolean | null
  isPublished: boolean | null
}
type CourseRow = { id: number; title: string; price: number; status: string }
type ProductRow = {
  id: number
  title: string
  price: number
  isPublished: boolean | null
}
type BundleRow = {
  id: number
  title: string
  price: number
  isPublished: boolean
}

export const SPONSOR_TYPES: { value: SponsorType; label: string }[] = [
  { value: "test", label: "Test series" },
  { value: "course", label: "Course" },
  { value: "product", label: "Study notes" },
  { value: "bundle", label: "Bundle" },
]

export function useCatalog() {
  return useLoad<Catalog>(async () => {
    const [tests, courses, products, bundles] = await Promise.all([
      teacherApi<TestRow[]>("teacher/tests/list"),
      teacherApi<CourseRow[]>("teacher/courses/list"),
      teacherApi<{ products: ProductRow[] }>(
        "teacher/products/list" + qs({ page: 1, limit: 100 })
      ),
      teacherApi<{ bundles: BundleRow[] }>(
        "teacher/bundles/list" + qs({ page: 1, limit: 100 })
      ),
    ])
    return {
      test: tests.map((t) => ({
        id: t.id,
        title: t.title,
        price: Number(t.isFree ? 0 : t.price),
        live: !!t.isPublished,
      })),
      course: courses.map((c) => ({
        id: c.id,
        title: c.title,
        price: Number(c.price),
        live: c.status === "published",
      })),
      product: products.products.map((p) => ({
        id: p.id,
        title: p.title,
        price: Number(p.price),
        live: !!p.isPublished,
      })),
      bundle: bundles.bundles.map((b) => ({
        id: b.id,
        title: b.title,
        price: Number(b.price),
        live: b.isPublished,
      })),
    }
  })
}

type Candidate = {
  id: number
  name: string
  maskedEmail: string | null
  maskedPhone: string | null
  joinedAt: string | null
}

type CheckResult = {
  isValid: boolean
  message?: string
  user: {
    status: "student" | "multiple_students" | "not_student" | "not_found"
    statusMessage?: string
    candidates?: Candidate[]
    exists: boolean
    id?: number
    name?: string
    phoneNumber?: string
    email?: string
  }
  content: { title: string; price: number; isFree: boolean }
  cost: { testPrice: number; commissionAmount: number; formula: string }
  isFreeEnrollment: boolean
  errors?: string[]
}

type EnrollResult = {
  success: boolean
  message: string
  newUserCreated: boolean
  temporaryPassword?: string
  credentialsSent?: boolean
}

const IDENT_OK = (s: string) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim()) ||
  /^(\+?91)?[6-9]\d{9}$/.test(s.replace(/[\s-]/g, ""))

export function SponsorDialog({
  open,
  onOpenChange,
  catalog,
  initialIdentifier = "",
  onEnrolled,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  catalog: Catalog | null
  initialIdentifier?: string
  onEnrolled?: () => void
}) {
  const [type, setType] = useState<SponsorType>("test")
  const [contentId, setContentId] = useState("")
  const [identifier, setIdentifier] = useState(initialIdentifier)
  const [check, setCheck] = useState<CheckResult | null>(null)
  const [pick, setPick] = useState<number | undefined>()
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [phone, setPhone] = useState("")
  const [sendCredentials, setSendCredentials] = useState(true)
  const [done, setDone] = useState<EnrollResult | null>(null)
  const checking = useAction()
  const enrolling = useAction()
  const [wasOpen, setWasOpen] = useState(false)

  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setIdentifier(initialIdentifier)
      setCheck(null)
      setPick(undefined)
      setDone(null)
      setName("")
      setEmail("")
      setPhone("")
      checking.setError(null)
      enrolling.setError(null)
    }
  }

  const options = (catalog?.[type] ?? []).filter((i) => i.live && i.price > 0)

  const clear = () => {
    setCheck(null)
    setPick(undefined)
  }

  const runCheck = async (studentUserId?: number) => {
    if (!IDENT_OK(identifier)) {
      checking.setError("Enter a valid email or 10-digit mobile number")
      return
    }
    if (!contentId) {
      checking.setError("Pick an item first")
      return
    }
    const res = await checking.run(() =>
      teacherApi<CheckResult>("teacher/sponsor-student/check", {
        identifier: identifier.trim(),
        contentId: Number(contentId),
        contentType: type,
        studentUserId,
      })
    )
    if (res) {
      setCheck((prev) =>
        res.user.candidates || !prev?.user.candidates
          ? res
          : { ...res, user: { ...res.user, candidates: prev.user.candidates } }
      )
    }
  }

  const status = check?.user.status
  const isNew = status === "not_found"
  const canEnroll =
    !!check?.isValid &&
    (status === "student" || status === "not_found") &&
    (!isNew || name.trim().length > 0)

  const enroll = async () => {
    if (!check) return
    const res = await enrolling.run(() =>
      teacherApi<EnrollResult>("teacher/sponsor-student/enroll", {
        identifier: identifier.trim(),
        contentId: Number(contentId),
        contentType: type,
        ...(status === "student" && check.user.id
          ? { studentUserId: check.user.id }
          : {}),
        ...(isNew
          ? {
              studentName: name.trim(),
              studentEmail: email.trim() || undefined,
              studentPhone: phone.trim() || undefined,
              sendCredentials,
            }
          : {}),
      })
    )
    if (res) {
      toast.add({ title: "Student enrolled", description: res.message })
      onEnrolled?.()
      if (res.newUserCreated) setDone(res)
      else onOpenChange(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Sponsor a student</DialogTitle>
          <DialogDescription>
            Enrol a student into one of your paid items for free. Nothing is
            charged to your wallet.
          </DialogDescription>
        </DialogHeader>

        {done ? (
          <Alert>
            <AlertTitle>{done.message}</AlertTitle>
            <AlertDescription>
              A new student account was created.
              {done.credentialsSent
                ? " Sign-in details were sent to the student."
                : ""}
              {done.temporaryPassword && (
                <span className="block">
                  Temporary password:{" "}
                  <strong className="font-mono">
                    {done.temporaryPassword}
                  </strong>
                </span>
              )}
            </AlertDescription>
          </Alert>
        ) : (
          <div className="flex flex-col gap-4">
            <Field label="Item type">
              <Select
                value={type}
                onChange={(e) => {
                  setType(e.target.value as SponsorType)
                  setContentId("")
                  clear()
                }}
                options={SPONSOR_TYPES}
              />
            </Field>
            <Field
              label="Item"
              hint="Only paid, published items can be sponsored."
            >
              <Select
                value={contentId}
                onChange={(e) => {
                  setContentId(e.target.value)
                  clear()
                }}
                options={[
                  {
                    value: "",
                    label: catalog ? "Select an item" : "Loading...",
                  },
                  ...options.map((o) => ({
                    value: o.id,
                    label: `${o.title} (${money(o.price)})`,
                  })),
                ]}
              />
            </Field>
            <Field label="Student email or mobile number">
              <Input
                value={identifier}
                onChange={(e) => {
                  setIdentifier(e.target.value)
                  clear()
                }}
              />
            </Field>
            <div>
              <Button
                variant="outline"
                disabled={checking.busy}
                onClick={() => runCheck()}
              >
                {checking.busy ? "Checking..." : "Check"}
              </Button>
            </div>
            <ErrorText>{checking.error}</ErrorText>

            {check && (
              <Alert variant={check.isValid ? "default" : "destructive"}>
                <AlertTitle className="flex flex-wrap items-center gap-2">
                  {check.content.title}
                  <Badge variant="outline">
                    {check.user.status.replace(/_/g, " ")}
                  </Badge>
                </AlertTitle>
                <AlertDescription className="flex flex-col gap-1">
                  {check.user.name && <span>Student: {check.user.name}</span>}
                  {check.user.statusMessage && (
                    <span>{check.user.statusMessage}</span>
                  )}
                  {check.message && <span>{check.message}</span>}
                  <span>
                    Price {money(check.content.price)}, your cost{" "}
                    {money(check.cost.commissionAmount)}
                  </span>
                  {check.errors?.map((e) => (
                    <span key={e}>{e}</span>
                  ))}
                </AlertDescription>
              </Alert>
            )}

            {check?.user.candidates && (
              <Field label="Several accounts share this identifier. Pick one.">
                <RadioGroup
                  value={pick !== undefined ? String(pick) : ""}
                  onValueChange={(v) => {
                    const id = Number(v)
                    setPick(id)
                    runCheck(id)
                  }}
                >
                  {check.user.candidates.map((c) => (
                    <div key={c.id} className="flex items-center gap-2">
                      <RadioGroupItem
                        value={String(c.id)}
                        id={`cand-${c.id}`}
                      />
                      <Label htmlFor={`cand-${c.id}`}>
                        {c.name} {c.maskedEmail ?? ""} {c.maskedPhone ?? ""}
                      </Label>
                    </div>
                  ))}
                </RadioGroup>
              </Field>
            )}

            {isNew && (
              <div className="flex flex-col gap-3">
                <p className="text-sm">
                  No account found. A new student account will be created.
                </p>
                <Field label="Student name">
                  <Input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </Field>
                {identifier.includes("@") ? (
                  <Field label="Mobile number (optional)">
                    <Input
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </Field>
                ) : (
                  <Field label="Email (optional)">
                    <Input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </Field>
                )}
                <Checkbox
                  label="Send sign-in details to the student"
                  checked={sendCredentials}
                  onCheckedChange={setSendCredentials}
                />
              </div>
            )}
            <ErrorText>{enrolling.error}</ErrorText>
          </div>
        )}

        <DialogFooter>
          {done ? (
            <Button onClick={() => onOpenChange(false)}>Done</Button>
          ) : (
            <Button disabled={!canEnroll || enrolling.busy} onClick={enroll}>
              {enrolling.busy ? "Enrolling..." : "Enrol student"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
