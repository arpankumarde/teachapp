"use client"

import { useState } from "react"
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
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Button,
  Checkbox,
  ConfirmButton,
  ErrorText,
  Field,
  Input,
  Loading,
  PageTitle,
  Section,
  Select,
  Table,
  date,
  money,
  useAction,
  useLoad,
} from "@/components/dash"
import { qs, teacherApi } from "@/lib/client"
import {
  Pager,
  fromLocalInput,
  notify,
  numOrNull,
  toLocalInput,
} from "../live-tests/_shared/content"

type AppliesTo =
  "all" | "tests" | "courses" | "live_tests" | "bundles" | "digital_products"

type PromoCode = {
  id: number
  code: string
  discountType: "percentage" | "fixed"
  discountValue: string | number
  appliesTo: AppliesTo | "subscription"
  targetItemIds: number[] | null
  minPurchaseAmount: string | number | null
  maxDiscountAmount: string | number | null
  usageLimit: number | null
  usageCount: number
  perUserLimit: number | null
  validFrom: string
  validUntil: string | null
  isActive: boolean
  isPublic: boolean
}

const APPLIES_TO: { value: AppliesTo; label: string }[] = [
  { value: "all", label: "Everything I sell" },
  { value: "tests", label: "Test series" },
  { value: "courses", label: "Courses" },
  { value: "live_tests", label: "Live tests" },
  { value: "bundles", label: "Bundles" },
  { value: "digital_products", label: "Study notes" },
]

const TABS = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "scheduled", label: "Scheduled" },
  { value: "expired", label: "Expired" },
]
const LIMIT = 20

export default function PromoCodesPage() {
  const [tab, setTab] = useState("all")
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState<PromoCode | "new" | null>(null)
  const act = useAction()

  const list = useLoad(
    () =>
      teacherApi<{ promoCodes: PromoCode[]; total: number }>(
        "teacher/promo-codes/list" +
          qs({ status: tab === "all" ? undefined : tab, page, limit: LIMIT })
      ),
    [tab, page]
  )

  const deactivate = async (p: PromoCode) => {
    const res = await act.run(() =>
      teacherApi("teacher/promo-codes/update", {
        promoCodeId: p.id,
        isActive: false,
      })
    )
    if (res) {
      notify(`${p.code} deactivated`)
      list.reload()
    }
  }

  const reactivate = async (p: PromoCode) => {
    const res = await act.run(() =>
      teacherApi<{ message: string }>("teacher/promo-codes/reactivate", {
        promoCodeId: p.id,
      })
    )
    if (res) {
      notify(`${p.code} reactivated`, res.message)
      list.reload()
    }
  }

  const remove = async (p: PromoCode) => {
    const res = await act.run(() =>
      teacherApi<{ message: string }>("teacher/promo-codes/delete", {
        promoCodeId: p.id,
      })
    )
    if (res) {
      notify(`${p.code} deleted`, res.message)
      list.reload()
    }
  }

  return (
    <>
      <PageTitle
        actions={
          <Button onClick={() => setEditing("new")}>New promo code</Button>
        }
      >
        Promo codes
      </PageTitle>

      <Tabs
        value={tab}
        onValueChange={(v) => {
          setTab(String(v))
          setPage(1)
        }}
        className="mb-4"
      >
        <TabsList>
          {TABS.map((t) => (
            <TabsTrigger key={t.value} value={t.value}>
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <Section>
        <ErrorText>{list.error || act.error}</ErrorText>
        {list.loading && <Loading />}
        {list.data && (
          <>
            <Table
              rows={list.data.promoCodes}
              rowKey={(p) => p.id}
              empty="No promo codes here yet."
              columns={[
                {
                  label: "Code",
                  render: (p) => (
                    <div className="flex flex-col gap-1">
                      <span className="font-mono font-medium">{p.code}</span>
                      <div className="flex gap-1">
                        <Badge variant={p.isActive ? "default" : "outline"}>
                          {p.isActive ? "Active" : "Inactive"}
                        </Badge>
                        {p.isPublic && (
                          <Badge variant="secondary">Public</Badge>
                        )}
                      </div>
                    </div>
                  ),
                },
                {
                  label: "Discount",
                  render: (p) =>
                    p.discountType === "percentage"
                      ? `${Number(p.discountValue)}%`
                      : money(p.discountValue),
                },
                {
                  label: "Applies to",
                  render: (p) => {
                    const label =
                      APPLIES_TO.find((a) => a.value === p.appliesTo)?.label ??
                      p.appliesTo
                    return p.targetItemIds?.length
                      ? `${label} (${p.targetItemIds.length} selected)`
                      : label
                  },
                },
                {
                  label: "Used",
                  render: (p) =>
                    `${p.usageCount ?? 0}${p.usageLimit ? ` / ${p.usageLimit}` : ""}`,
                },
                {
                  label: "Valid",
                  render: (p) => (
                    <div className="text-xs">
                      <div>From {date(p.validFrom)}</div>
                      <div>
                        Until {p.validUntil ? date(p.validUntil) : "no end"}
                      </div>
                    </div>
                  ),
                },
                {
                  label: "Actions",
                  render: (p) => (
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setEditing(p)}
                      >
                        Edit
                      </Button>
                      {p.isActive ? (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={act.busy}
                          onClick={() => deactivate(p)}
                        >
                          Deactivate
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={act.busy}
                          onClick={() => reactivate(p)}
                        >
                          Reactivate
                        </Button>
                      )}
                      <ConfirmButton
                        disabled={act.busy}
                        message={`Delete promo code ${p.code}?`}
                        onConfirm={() => remove(p)}
                      >
                        Delete
                      </ConfirmButton>
                    </div>
                  ),
                },
              ]}
            />
            <Pager
              page={page}
              total={list.data.total}
              limit={LIMIT}
              onPage={setPage}
            />
          </>
        )}
      </Section>

      <Dialog
        open={editing !== null}
        onOpenChange={(o) => !o && setEditing(null)}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          {editing !== null && (
            <PromoForm
              key={editing === "new" ? "new" : editing.id}
              promo={editing === "new" ? null : editing}
              onDone={() => {
                setEditing(null)
                list.reload()
              }}
              onCancel={() => setEditing(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}

type Target = { id: number; title: string }

async function loadTargets(appliesTo: AppliesTo): Promise<Target[]> {
  const pick = (rows: { id: number; title: string }[]) =>
    rows.map((r) => ({ id: r.id, title: r.title }))
  switch (appliesTo) {
    case "tests":
      return pick(await teacherApi<Target[]>("teacher/tests/list"))
    case "courses":
      return pick(await teacherApi<Target[]>("teacher/courses/list"))
    case "live_tests":
      return pick(
        (
          await teacherApi<{ tests: Target[] }>(
            "teacher/live-tests/list" + qs({ limit: 1000 })
          )
        ).tests
      )
    case "bundles":
      return pick(
        (
          await teacherApi<{ bundles: Target[] }>(
            "teacher/bundles/list" + qs({ page: 1, limit: 100 })
          )
        ).bundles
      )
    case "digital_products":
      return pick(
        (
          await teacherApi<{ products: Target[] }>(
            "teacher/products/list" + qs({ page: 1, limit: 100 })
          )
        ).products
      )
    default:
      return []
  }
}

function PromoForm({
  promo,
  onDone,
  onCancel,
}: {
  promo: PromoCode | null
  onDone: () => void
  onCancel: () => void
}) {
  const act = useAction()
  const [f, setF] = useState(() => ({
    code: promo?.code ?? "",
    discountType: promo?.discountType ?? "percentage",
    discountValue: promo ? String(Number(promo.discountValue)) : "10",
    appliesTo: (promo?.appliesTo === "subscription"
      ? "all"
      : (promo?.appliesTo ?? "all")) as AppliesTo,
    targetItemIds: promo?.targetItemIds ?? [],
    minPurchaseAmount:
      promo?.minPurchaseAmount != null
        ? String(Number(promo.minPurchaseAmount))
        : "",
    maxDiscountAmount:
      promo?.maxDiscountAmount != null
        ? String(Number(promo.maxDiscountAmount))
        : "",
    usageLimit: promo?.usageLimit != null ? String(promo.usageLimit) : "",
    perUserLimit: promo?.perUserLimit != null ? String(promo.perUserLimit) : "",
    validFrom: toLocalInput(promo?.validFrom ?? new Date()),
    validUntil: toLocalInput(promo?.validUntil),
    isPublic: promo?.isPublic ?? false,
  }))
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) =>
    setF((p) => ({ ...p, [k]: v }))

  const targets = useLoad(() => loadTargets(f.appliesTo), [f.appliesTo])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const body = {
      code: f.code.trim().toUpperCase(),
      discountType: f.discountType,
      discountValue: Number(f.discountValue),
      appliesTo: f.appliesTo,
      targetItemIds: f.appliesTo === "all" ? [] : f.targetItemIds,
      minPurchaseAmount: numOrNull(f.minPurchaseAmount),
      maxDiscountAmount: numOrNull(f.maxDiscountAmount),
      usageLimit: numOrNull(f.usageLimit),
      perUserLimit: numOrNull(f.perUserLimit),
      validFrom: fromLocalInput(f.validFrom) ?? undefined,
      validUntil: fromLocalInput(f.validUntil),
      isPublic: f.isPublic,
    }
    const res = await act.run(() =>
      promo
        ? teacherApi("teacher/promo-codes/update", {
            promoCodeId: promo.id,
            ...body,
          })
        : teacherApi("teacher/promo-codes/create", body)
    )
    if (res) {
      notify(promo ? "Promo code saved" : "Promo code created")
      onDone()
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>
          {promo ? `Edit ${promo.code}` : "New promo code"}
        </DialogTitle>
        <DialogDescription>
          Students enter the code at checkout. Leave limits empty for no limit.
        </DialogDescription>
      </DialogHeader>
      <form onSubmit={submit} className="flex flex-col gap-3">
        <Field label="Code" hint="3 to 50 characters, saved in capitals.">
          <Input
            required
            minLength={3}
            maxLength={50}
            value={f.code}
            onChange={(e) => set("code", e.target.value.toUpperCase())}
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Discount type">
            <Select
              value={f.discountType}
              options={[
                { value: "percentage", label: "Percentage" },
                { value: "fixed", label: "Fixed amount (Rs)" },
              ]}
              onChange={(e) =>
                set("discountType", e.target.value as "percentage" | "fixed")
              }
            />
          </Field>
          <Field label="Discount value">
            <Input
              type="number"
              required
              min={0.01}
              step="any"
              max={f.discountType === "percentage" ? 100 : undefined}
              value={f.discountValue}
              onChange={(e) => set("discountValue", e.target.value)}
            />
          </Field>
        </div>
        <Field label="Applies to">
          <Select
            value={f.appliesTo}
            options={APPLIES_TO}
            onChange={(e) => {
              set("appliesTo", e.target.value as AppliesTo)
              set("targetItemIds", [])
            }}
          />
        </Field>
        {f.appliesTo !== "all" && (
          <Field
            label="Only these items"
            hint="Leave all unticked to apply to every item of this type."
          >
            <div className="flex max-h-48 flex-col gap-2 overflow-y-auto rounded-xl border p-3">
              {targets.loading && <Loading />}
              <ErrorText>{targets.error}</ErrorText>
              {targets.data?.length === 0 && (
                <span className="text-sm text-muted-foreground">
                  Nothing of this type yet.
                </span>
              )}
              {targets.data?.map((t) => (
                <Checkbox
                  key={t.id}
                  label={t.title}
                  checked={f.targetItemIds.includes(t.id)}
                  onCheckedChange={(v) =>
                    set(
                      "targetItemIds",
                      v
                        ? [...f.targetItemIds, t.id]
                        : f.targetItemIds.filter((x) => x !== t.id)
                    )
                  }
                />
              ))}
            </div>
          </Field>
        )}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Minimum purchase (Rs)">
            <Input
              type="number"
              min={0}
              value={f.minPurchaseAmount}
              onChange={(e) => set("minPurchaseAmount", e.target.value)}
            />
          </Field>
          <Field label="Maximum discount (Rs)">
            <Input
              type="number"
              min={1}
              value={f.maxDiscountAmount}
              onChange={(e) => set("maxDiscountAmount", e.target.value)}
            />
          </Field>
          <Field label="Total uses">
            <Input
              type="number"
              min={1}
              value={f.usageLimit}
              onChange={(e) => set("usageLimit", e.target.value)}
            />
          </Field>
          <Field label="Uses per student">
            <Input
              type="number"
              min={1}
              value={f.perUserLimit}
              onChange={(e) => set("perUserLimit", e.target.value)}
            />
          </Field>
          <Field label="Valid from">
            <Input
              type="datetime-local"
              value={f.validFrom}
              onChange={(e) => set("validFrom", e.target.value)}
            />
          </Field>
          <Field label="Valid until" hint="Empty means no end date.">
            <Input
              type="datetime-local"
              value={f.validUntil}
              onChange={(e) => set("validUntil", e.target.value)}
            />
          </Field>
        </div>
        <div className="flex items-center gap-2">
          <Switch
            id="promo-public"
            checked={f.isPublic}
            onCheckedChange={(v) => set("isPublic", v)}
          />
          <Label htmlFor="promo-public">
            Show this code publicly on the product pages
          </Label>
        </div>
        <ErrorText>{act.error}</ErrorText>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" disabled={act.busy}>
            {promo ? "Save" : "Create"}
          </Button>
        </DialogFooter>
      </form>
    </>
  )
}
