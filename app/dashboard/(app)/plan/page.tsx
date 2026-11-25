"use client"

import { useState } from "react"
import { qs, teacherApi } from "@/lib/client"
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
  money,
  useAction,
  useLoad,
} from "@/components/dash"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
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
import { toast } from "@/components/ui/toast"
import { Pager, StatusBadge } from "../profile/_kit"

type Plan = {
  id: number
  name: string
  description: string | null
  price: number
  durationDays: number
  billingCycle: string
  platformFeePercentage: number
  features: unknown
  isActive: boolean | null
}

type Status = {
  id: number
  planId: number
  status: string
  startDate: string | null
  endDate: string | null
  autoRenew: boolean | null
  planName: string
  planPrice: number
  planDurationDays: number
  platformFeePercentage: number
  hasAccountFeeOverride: boolean
} | null

type PaymentInfo = {
  paymentMode: "normal" | "recurring"
  walletBalance: number
  introOfferEligible: boolean
  introOfferPlanIds: number[]
  introOfferPrice: number
}

type Mandate = {
  mandateId: string | null
  mandateStatus: string | null
  nextChargeDate: string | null
  mandateMaxAmount: string | number | null
} | null

type Txn = {
  id: number
  planName: string
  amount: number
  status: string
  paymentMethod: string | null
  transactionId: string | null
  invoiceNumber: string | null
  transactionDate: string | null
  createdAt: string | null
}

type PayuData = Record<string, string | undefined> & { payuUrl: string }

type Promo = {
  code: string
  discountAmount: number
  finalPrice: number
  recurringScope: "first_month" | "every_month"
}

// Same hand-off as Testkart's PayU redirect page: an auto-submitting form to the gateway.
function goToPayu(data: PayuData) {
  const { payuUrl, ...fields } = data
  const form = document.createElement("form")
  form.method = "POST"
  form.action = payuUrl
  form.style.display = "none"
  for (const [name, value] of Object.entries(fields)) {
    if (value === undefined || value === null) continue
    const input = document.createElement("input")
    input.type = "hidden"
    input.name = name
    input.value = String(value)
    form.appendChild(input)
  }
  document.body.appendChild(form)
  form.submit()
}

function features(f: unknown): string[] {
  if (Array.isArray(f)) return f.map((x) => String(x))
  return []
}

function ConfirmDialog({
  plan,
  info,
  onClose,
  onDone,
}: {
  plan: Plan
  info: PaymentInfo
  onClose: () => void
  onDone: () => void
}) {
  const [code, setCode] = useState("")
  const [promo, setPromo] = useState<Promo | null>(null)
  const [useWallet, setUseWallet] = useState(true)
  const promoAct = useAction()
  const pay = useAction()
  const recurring = info.paymentMode === "recurring"
  const intro = recurring && info.introOfferPlanIds.includes(plan.id)
  const payable = intro
    ? info.introOfferPrice
    : (promo?.finalPrice ?? plan.price)
  const walletPart =
    !recurring && useWallet ? Math.min(info.walletBalance, payable) : 0

  async function applyPromo() {
    const res = await promoAct.run(() =>
      teacherApi<Promo>("teacher/subscription/validate-promo", {
        code: code.trim(),
        planId: plan.id,
      })
    )
    setPromo(res)
  }

  async function confirm() {
    if (recurring) {
      const res = await pay.run(() =>
        teacherApi<PayuData>("payment/payu/recurring/create-mandate", {
          planId: plan.id,
          promoCode: intro ? undefined : promo?.code,
        })
      )
      if (res) goToPayu(res)
      return
    }
    const res = await pay.run(() =>
      teacherApi<
        | { status: "completed" }
        | {
            status: "payment_required"
            walletDeducted: number
            payuData: PayuData
          }
      >("teacher/subscription/wallet-subscribe", {
        planId: plan.id,
        useWallet,
        promoCode: promo?.code,
      })
    )
    if (!res) return
    if (res.status === "completed") {
      toast.add({ title: "Subscription activated", description: plan.name })
      onDone()
    } else {
      toast.add({
        title: "Opening the payment page",
        description:
          res.walletDeducted > 0
            ? `${money(res.walletDeducted)} taken from your balance.`
            : undefined,
      })
      goToPayu(res.payuData)
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && !pay.busy && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Subscribe to {plan.name}</DialogTitle>
          <DialogDescription>
            {money(plan.price)} for {plan.durationDays} days.
            {recurring && " Autopay renews it each period."}
          </DialogDescription>
        </DialogHeader>
        {intro ? (
          <p className="text-sm">
            Intro offer: {money(info.introOfferPrice)} for the first period.
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            <Field label="Promo code">
              <div className="flex gap-2">
                <Input
                  value={code}
                  disabled={!!promo}
                  onChange={(e) => setCode(e.target.value)}
                />
                {promo ? (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setPromo(null)
                      setCode("")
                    }}
                  >
                    Remove
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    disabled={promoAct.busy || !code.trim()}
                    onClick={applyPromo}
                  >
                    Apply
                  </Button>
                )}
              </div>
            </Field>
            {promo && (
              <p className="text-sm">
                {promo.code}: {money(promo.discountAmount)} off
                {promo.recurringScope === "every_month"
                  ? " every period"
                  : " the first period"}
                .
              </p>
            )}
            <ErrorText>{promoAct.error}</ErrorText>
          </div>
        )}
        {!recurring && info.walletBalance > 0 && (
          <div className="flex items-center gap-2">
            <Switch
              id="use-wallet"
              checked={useWallet}
              onCheckedChange={setUseWallet}
            />
            <Label htmlFor="use-wallet">
              Use earnings balance ({money(info.walletBalance)})
            </Label>
          </div>
        )}
        <div className="flex flex-col gap-1 text-sm">
          <div className="flex justify-between">
            <span>Due today</span>
            <span>{money(payable)}</span>
          </div>
          {walletPart > 0 && (
            <>
              <div className="flex justify-between">
                <span>From balance</span>
                <span>- {money(walletPart)}</span>
              </div>
              <div className="flex justify-between font-medium">
                <span>To pay online</span>
                <span>{money(payable - walletPart)}</span>
              </div>
            </>
          )}
        </div>
        <ErrorText>{pay.error}</ErrorText>
        <DialogFooter>
          <Button variant="outline" disabled={pay.busy} onClick={onClose}>
            Cancel
          </Button>
          <Button disabled={pay.busy} onClick={confirm}>
            {pay.busy ? "Processing..." : "Confirm and pay"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function History() {
  const [page, setPage] = useState(1)
  const { data, error, loading } = useLoad(
    () =>
      teacherApi<{ transactions: Txn[]; totalCount: number; limit: number }>(
        "teacher/subscription/history" + qs({ page, limit: 10 })
      ),
    [page]
  )
  return (
    <Section title="Billing history">
      <ErrorText>{error}</ErrorText>
      {loading && !data ? (
        <Loading />
      ) : (
        data && (
          <>
            <Table
              rows={data.transactions}
              rowKey={(t) => t.id}
              empty="No payments yet."
              columns={[
                {
                  label: "Date",
                  render: (t) => date(t.transactionDate ?? t.createdAt),
                },
                { label: "Plan", render: (t) => t.planName },
                { label: "Amount", render: (t) => money(t.amount) },
                {
                  label: "Status",
                  render: (t) => <StatusBadge status={t.status} />,
                },
                { label: "Method", render: (t) => t.paymentMethod ?? "-" },
                {
                  label: "Reference",
                  render: (t) => t.invoiceNumber ?? t.transactionId ?? "-",
                },
              ]}
            />
            <Pager
              page={page}
              total={data.totalCount}
              limit={data.limit || 10}
              onPage={setPage}
            />
          </>
        )
      )}
    </Section>
  )
}

export default function PlanPage() {
  const info = useLoad(
    () => teacherApi<PaymentInfo>("teacher/subscription/payment-info"),
    []
  )
  const status = useLoad(
    () => teacherApi<Status>("teacher/subscription/status"),
    []
  )
  const plans = useLoad(
    () => teacherApi<Plan[]>("teacher/subscription/plans"),
    []
  )
  const recurring = info.data?.paymentMode === "recurring"
  const mandate = useLoad(
    () =>
      recurring
        ? teacherApi<Mandate>("teacher/subscription/mandate/status")
        : Promise.resolve(null),
    [recurring]
  )
  const [pending, setPending] = useState<Plan | null>(null)
  const act = useAction()
  const sub = status.data
  const autopayActive = recurring && mandate.data?.mandateStatus === "active"

  async function choose(p: Plan) {
    if (Number(p.price) === 0) {
      const res = await act.run(() =>
        teacherApi("teacher/subscription/subscribe", { planId: p.id })
      )
      if (res) {
        toast.add({ title: "Free plan activated" })
        status.reload()
      }
      return
    }
    setPending(p)
  }

  async function cancelSub() {
    const res = await act.run(() =>
      teacherApi("teacher/subscription/cancel", {})
    )
    if (res) {
      toast.add({ title: "Subscription cancelled" })
      status.reload()
      mandate.reload()
    }
  }

  async function cancelAutopay() {
    if (!sub) return
    const res = await act.run(() =>
      teacherApi<{ message: string }>("teacher/subscription/mandate/cancel", {
        subscriptionId: sub.id,
      })
    )
    if (res) {
      toast.add({ title: "Autopay turned off", description: res.message })
      status.reload()
      mandate.reload()
    }
  }

  return (
    <div>
      <PageTitle>Plan and billing</PageTitle>
      <ErrorText>
        {info.error ||
          status.error ||
          plans.error ||
          mandate.error ||
          act.error}
      </ErrorText>

      <Section title="Current plan">
        {status.loading && !status.data ? (
          <Loading />
        ) : sub ? (
          <div className="flex flex-col gap-3 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-base font-medium">{sub.planName}</span>
              <StatusBadge status={sub.status} />
              {recurring && (
                <Badge variant={autopayActive ? "default" : "outline"}>
                  Autopay {autopayActive ? "on" : "off"}
                </Badge>
              )}
            </div>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
              <dt className="text-muted-foreground">Price</dt>
              <dd>{money(sub.planPrice)}</dd>
              <dt className="text-muted-foreground">Platform fee</dt>
              <dd>{sub.platformFeePercentage}%</dd>
              <dt className="text-muted-foreground">Started</dt>
              <dd>{date(sub.startDate)}</dd>
              <dt className="text-muted-foreground">
                {sub.autoRenew ? "Renews" : "Ends"}
              </dt>
              <dd>{date(sub.endDate)}</dd>
              {autopayActive && mandate.data?.nextChargeDate && (
                <>
                  <dt className="text-muted-foreground">Next charge</dt>
                  <dd>{date(mandate.data.nextChargeDate)}</dd>
                </>
              )}
            </dl>
            <div className="flex flex-wrap gap-2">
              {autopayActive && (
                <ConfirmButton
                  disabled={act.busy}
                  message="Turn off autopay? You will not be charged again and must renew yourself."
                  onConfirm={cancelAutopay}
                >
                  Turn off autopay
                </ConfirmButton>
              )}
              {sub.planPrice > 0 && (
                <ConfirmButton
                  disabled={act.busy}
                  message="Cancel your subscription? You keep it until the end of this period."
                  onConfirm={cancelSub}
                >
                  Cancel subscription
                </ConfirmButton>
              )}
            </div>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            No active subscription. You pay the standard platform fee.
          </p>
        )}
        {info.data && !recurring && (
          <p className="text-sm text-muted-foreground">
            Earnings balance available for plans:{" "}
            {money(info.data.walletBalance)}
          </p>
        )}
      </Section>

      <Section title="Plans">
        {plans.loading && !plans.data ? (
          <Loading />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {(plans.data ?? []).map((p) => {
              const current = sub?.planId === p.id
              const intro =
                recurring && info.data?.introOfferPlanIds.includes(p.id)
              return (
                <Card key={p.id}>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      {p.name}
                      {current && <Badge>Current</Badge>}
                    </CardTitle>
                    <CardDescription>
                      {money(p.price)} / {p.durationDays} days -{" "}
                      {p.platformFeePercentage}% platform fee
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-2 text-sm">
                    {p.description && <p>{p.description}</p>}
                    {features(p.features).length > 0 && (
                      <ul className="list-disc ps-5">
                        {features(p.features).map((x, i) => (
                          <li key={i}>{x}</li>
                        ))}
                      </ul>
                    )}
                    {intro && info.data && (
                      <Badge variant="secondary">
                        First period {money(info.data.introOfferPrice)}
                      </Badge>
                    )}
                  </CardContent>
                  <CardFooter>
                    <Button
                      disabled={
                        act.busy ||
                        !info.data ||
                        (current &&
                          !(recurring && !autopayActive && p.price > 0))
                      }
                      onClick={() => choose(p)}
                    >
                      {current
                        ? recurring && !autopayActive && p.price > 0
                          ? "Restart autopay"
                          : "Current plan"
                        : Number(p.price) === 0
                          ? "Switch to free"
                          : "Choose plan"}
                    </Button>
                  </CardFooter>
                </Card>
              )
            })}
          </div>
        )}
      </Section>

      <History />

      {pending && info.data && (
        <ConfirmDialog
          plan={pending}
          info={info.data}
          onClose={() => setPending(null)}
          onDone={() => {
            setPending(null)
            status.reload()
            info.reload()
          }}
        />
      )}
    </div>
  )
}
