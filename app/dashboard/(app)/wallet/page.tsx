"use client"

import { useState } from "react"
import { qs, teacherApi } from "@/lib/client"
import {
  Button,
  ConfirmButton,
  date,
  ErrorText,
  Field,
  FileInput,
  Input,
  Loading,
  money,
  PageTitle,
  Section,
  Table,
  Textarea,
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { toast } from "@/components/ui/toast"
import {
  KIND_LABEL,
  Stat,
  StatGrid,
  StatusBadge,
} from "../sales/_components/kit"

type Balance = {
  totalEarned: number
  totalCampaignBonuses: number
  totalWithdrawn: number
  totalSponsored: number
  totalPrizeDeductions: number
  totalSubscriptionWalletPayments: number
  availableBalance: number
  breakdown: Record<
    "sales" | "withdrawals" | "sponsored" | "subscriptionPayments" | "prizes",
    { count: number; amount: number }
  >
}

type Earning = {
  transactionDate: string | null
  testTitle: string
  studentName: string
  grossAmount: number
  platformFeePercentage: number
  amountEarned: number
  transactionType: string
  isLiveTest?: boolean
  couponCode?: string
  couponDiscount?: number
  isRefunded?: boolean
  refundedAt?: string | null
  refundReason?: string | null
}

type Withdrawal = {
  id: number
  amount: number
  status: "pending" | "completed" | "failed" | "cancelled"
  notes: string | null
  requestedDate: string | null
  processedDate: string | null
  cancelledAt: string | null
  transactionId: string | null
}

type Withdrawals = {
  withdrawals: Withdrawal[]
  dailyLimit: { lastRequestedAt: string | null; nextAvailableAt: string | null }
}

type BankDetails = {
  bankAccountHolderName: string
  bankAccountNumber: string
  bankIfscCode: string
  bankName: string
  upiId: string | null
  panNumber: string
  panCardImageBase64: string
  verificationStatus: "pending" | "verified" | "rejected"
  rejectionReason: string | null
  updatedAt: string
} | null

type Progress = { label: string; have: number; need: number }
type CampaignItem = {
  type: "mock_test" | "course"
  id: number
  title: string
  live: boolean
  inReview: boolean
  state: string
  progress: Progress[]
  approved: boolean
  note: string | null
  declines: number
  uncountedVideos: number
  examBonus: { title: string; amount: number } | null
  claimedExamBonus: string | null
}
type BonusOverview =
  | { campaign: null }
  | {
      campaign: {
        title: string
        startsAt: string
        maxDeclinesPerItem: number
      }
      slots: Record<
        "mock_test" | "course",
        { used: number; credited: number; limit: number; amount: number }
      >
      earned: number
      examEarned: number
      examCampaigns: {
        id: number
        title: string
        examName: string
        amount: number
        totalSlots: number
        slotsTaken: number
        perTeacher: number
        mine: number
        minTests: number
        minQuestions: number
        endsAt: string
      }[]
      items: CampaignItem[]
    }

type ExamOption = {
  campaignId: number
  title: string
  amount: number
  slotsLeft: number
  totalSlots: number
  endsAt: string
  canClaim: boolean
  reason: string | null
}
type BonusCheck =
  | { active: false; examOptions: ExamOption[] }
  | {
      active: true
      title: string
      amount: number
      canClaim: boolean
      reason: string | null
      progress: Progress[] | null
      videos:
        | {
            title: string
            minutes: number
            counted: boolean
            reason: string | null
          }[]
        | null
      minMinutesPerVideo: number
      examOptions: ExamOption[]
    }

const TYPE_LABEL: Record<string, string> = {
  sale: "Sale",
  withdrawal: "Withdrawal",
  sponsored: "Sponsored",
  prize_deduction: "Prize",
  subscription: "Plan payment",
  campaign_bonus: "Creator Bonus",
}

function BalanceTab({
  balance,
}: {
  balance: ReturnType<typeof useLoad<Balance>>
}) {
  const earnings = useLoad(() => teacherApi<Earning[]>("teacher/earnings/list"))
  const b = balance.data
  return (
    <>
      <ErrorText>{balance.error}</ErrorText>
      {b && (
        <Section title="Balance">
          <StatGrid>
            <Stat label="Available balance" value={money(b.availableBalance)} />
            <Stat
              label="Total earned"
              value={money(b.totalEarned)}
              previous={undefined}
            />
            <Stat label="Creator Bonus" value={money(b.totalCampaignBonuses)} />
            <Stat label="Withdrawn" value={money(b.totalWithdrawn)} />
            <Stat label="Sponsored" value={money(b.totalSponsored)} />
            <Stat
              label="Prize deductions"
              value={money(b.totalPrizeDeductions)}
            />
            <Stat
              label="Plan paid from wallet"
              value={money(b.totalSubscriptionWalletPayments)}
            />
          </StatGrid>
          <Table
            rows={Object.entries(b.breakdown)}
            rowKey={([k]) => k}
            columns={[
              { label: "Type", render: ([k]) => k.replace(/([A-Z])/g, " $1") },
              { label: "Count", render: ([, v]) => v.count },
              { label: "Amount", render: ([, v]) => money(v.amount) },
            ]}
          />
        </Section>
      )}
      <Section title="Transactions">
        <ErrorText>{earnings.error}</ErrorText>
        {earnings.loading && <Loading />}
        {earnings.data && (
          <Table
            rows={earnings.data.map((e, i) => ({ ...e, i }))}
            rowKey={(r) => r.i}
            empty="No transactions yet."
            columns={[
              { label: "Date", render: (r) => date(r.transactionDate) },
              {
                label: "Type",
                render: (r) => (
                  <Badge variant="outline">
                    {TYPE_LABEL[r.transactionType] ?? r.transactionType}
                  </Badge>
                ),
              },
              {
                label: "Item",
                render: (r) => (
                  <div className="flex flex-col gap-1">
                    <span>{r.testTitle}</span>
                    {r.couponCode && (
                      <span className="text-xs text-muted-foreground">
                        Code {r.couponCode} (-{money(r.couponDiscount)})
                      </span>
                    )}
                    {r.isRefunded && (
                      <span className="text-xs text-destructive">
                        Refunded {date(r.refundedAt)}
                        {r.refundReason ? `: ${r.refundReason}` : ""}
                      </span>
                    )}
                  </div>
                ),
              },
              { label: "Student", render: (r) => r.studentName || "-" },
              { label: "Gross", render: (r) => money(r.grossAmount) },
              { label: "Fee", render: (r) => `${r.platformFeePercentage}%` },
              { label: "Earned", render: (r) => money(r.amountEarned) },
            ]}
          />
        )}
      </Section>
    </>
  )
}

function RequestDialog({
  open,
  onOpenChange,
  available,
  onDone,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  available: number
  onDone: () => void
}) {
  const [amount, setAmount] = useState("")
  const [notes, setNotes] = useState("")
  const { busy, error, run, setError } = useAction()

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const n = Math.round(Number(amount) * 100) / 100
    if (!Number.isFinite(n) || n < 100) {
      setError("Minimum withdrawal amount is Rs 100")
      return
    }
    const res = await run(() =>
      teacherApi("teacher/withdrawal/request", {
        amount: n,
        notes: notes.trim() || undefined,
      })
    )
    if (res) {
      toast.add({ title: "Withdrawal requested" })
      setAmount("")
      setNotes("")
      onOpenChange(false)
      onDone()
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={submit} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>Request a withdrawal</DialogTitle>
            <DialogDescription>
              Available: {money(available)}. One request per day; minimum Rs
              100.
            </DialogDescription>
          </DialogHeader>
          <Field label="Amount (Rs)">
            <Input
              type="number"
              min={100}
              step="0.01"
              max={available}
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </Field>
          <Field label="Notes (optional)">
            <Textarea
              maxLength={500}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </Field>
          <ErrorText>{error}</ErrorText>
          <DialogFooter>
            <Button type="submit" disabled={busy}>
              {busy ? "Submitting..." : "Submit request"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function WithdrawalsTab({
  available,
  onChanged,
}: {
  available: number
  onChanged: () => void
}) {
  const list = useLoad(() => teacherApi<Withdrawals>("teacher/withdrawal/list"))
  const cancel = useAction()
  const [open, setOpen] = useState(false)
  const next = list.data?.dailyLimit.nextAvailableAt

  return (
    <Section title="Withdrawals">
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={() => setOpen(true)} disabled={!!next}>
          Request withdrawal
        </Button>
        {next && (
          <span className="text-sm text-muted-foreground">
            You can make your next request after {date(next)}.
          </span>
        )}
      </div>
      <ErrorText>{list.error || cancel.error}</ErrorText>
      {list.loading && !list.data && <Loading />}
      {list.data && (
        <Table
          rows={list.data.withdrawals}
          rowKey={(r) => r.id}
          empty="No withdrawals yet."
          columns={[
            { label: "Requested", render: (r) => date(r.requestedDate) },
            { label: "Amount", render: (r) => money(r.amount) },
            {
              label: "Status",
              render: (r) => <StatusBadge status={r.status} />,
            },
            {
              label: "Processed",
              render: (r) => date(r.processedDate ?? r.cancelledAt),
            },
            { label: "Reference", render: (r) => r.transactionId || "-" },
            { label: "Notes", render: (r) => r.notes || "-" },
            {
              label: "",
              render: (r) =>
                r.status === "pending" ? (
                  <ConfirmButton
                    disabled={cancel.busy}
                    message="Cancel this withdrawal request?"
                    onConfirm={async () => {
                      const res = await cancel.run(() =>
                        teacherApi("teacher/withdrawal/cancel", {
                          withdrawalId: r.id,
                        })
                      )
                      if (res) {
                        toast.add({ title: "Withdrawal cancelled" })
                        list.reload()
                        onChanged()
                      }
                    }}
                  >
                    Cancel
                  </ConfirmButton>
                ) : null,
            },
          ]}
        />
      )}
      <RequestDialog
        open={open}
        onOpenChange={setOpen}
        available={available}
        onDone={() => {
          list.reload()
          onChanged()
        }}
      />
    </Section>
  )
}

const EMPTY_BANK = {
  bankAccountHolderName: "",
  bankAccountNumber: "",
  bankIfscCode: "",
  bankName: "",
  upiId: "",
  panNumber: "",
  panCardImageBase64: "",
}

function BankTab() {
  const bank = useLoad(() => teacherApi<BankDetails>("teacher/bank-details"))
  const [form, setForm] = useState(EMPTY_BANK)
  const [loadedAt, setLoadedAt] = useState<string | null>(null)
  const { busy, error, run } = useAction()
  const d = bank.data

  if (d && d.updatedAt !== loadedAt) {
    setLoadedAt(d.updatedAt)
    setForm({
      bankAccountHolderName: d.bankAccountHolderName,
      bankAccountNumber: d.bankAccountNumber,
      bankIfscCode: d.bankIfscCode,
      bankName: d.bankName,
      upiId: d.upiId ?? "",
      panNumber: d.panNumber,
      panCardImageBase64: d.panCardImageBase64,
    })
  }

  const set = (k: keyof typeof EMPTY_BANK, v: string) =>
    setForm((f) => ({ ...f, [k]: v }))

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const res = await run(() =>
      teacherApi<BankDetails>("teacher/bank-details/add", {
        ...form,
        bankIfscCode: form.bankIfscCode.trim().toUpperCase(),
        panNumber: form.panNumber.trim().toUpperCase(),
        upiId: form.upiId.trim(),
      })
    )
    if (res) {
      toast.add({
        title: "Bank details submitted",
        description: "They will be verified before your next payout.",
      })
      bank.reload()
    }
  }

  return (
    <Section title="Bank details">
      <ErrorText>{bank.error}</ErrorText>
      {bank.loading && !bank.data && <Loading />}
      {d && (
        <Alert
          variant={
            d.verificationStatus === "rejected" ? "destructive" : "default"
          }
        >
          <AlertTitle className="flex items-center gap-2">
            Status <StatusBadge status={d.verificationStatus} />
          </AlertTitle>
          {d.rejectionReason && (
            <AlertDescription>Reason: {d.rejectionReason}</AlertDescription>
          )}
        </Alert>
      )}
      {!bank.loading && (
        <form onSubmit={submit} className="grid gap-4 md:grid-cols-2">
          <Field label="Account holder name">
            <Input
              required
              value={form.bankAccountHolderName}
              onChange={(e) => set("bankAccountHolderName", e.target.value)}
            />
          </Field>
          <Field label="Account number">
            <Input
              required
              inputMode="numeric"
              value={form.bankAccountNumber}
              onChange={(e) => set("bankAccountNumber", e.target.value)}
            />
          </Field>
          <Field label="IFSC code" hint="Like SBIN0001234">
            <Input
              required
              value={form.bankIfscCode}
              onChange={(e) =>
                set("bankIfscCode", e.target.value.toUpperCase())
              }
            />
          </Field>
          <Field label="Bank name">
            <Input
              required
              value={form.bankName}
              onChange={(e) => set("bankName", e.target.value)}
            />
          </Field>
          <Field label="UPI ID (optional)" hint="Like name@bank">
            <Input
              value={form.upiId}
              onChange={(e) => set("upiId", e.target.value)}
            />
          </Field>
          <Field label="PAN number" hint="Like ABCDE1234F">
            <Input
              required
              value={form.panNumber}
              onChange={(e) =>
                set(
                  "panNumber",
                  e.target.value.toUpperCase().replace(/\s+/g, "")
                )
              }
            />
          </Field>
          <div className="flex flex-col gap-2 md:col-span-2">
            <Field label="Photo of your PAN card">
              <FileInput
                folder="kyc/teachers"
                accept="image/png,image/jpeg,image/webp"
                label="PAN card image"
                onUploaded={(f) => set("panCardImageBase64", f.publicUrl)}
              />
            </Field>
            {form.panCardImageBase64.startsWith("https://") && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={form.panCardImageBase64}
                alt="PAN card"
                className="max-h-48 w-fit rounded-2xl border"
              />
            )}
          </div>
          <ErrorText>{error}</ErrorText>
          <div className="md:col-span-2">
            <Button type="submit" disabled={busy || !form.panCardImageBase64}>
              {busy
                ? "Submitting..."
                : d
                  ? "Update and resubmit"
                  : "Submit for verification"}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground md:col-span-2">
            You need at least Rs 100 in earnings before you can add bank
            details. Updating sends them for verification again.
          </p>
        </form>
      )}
    </Section>
  )
}

function CheckDialog({
  item,
  onClose,
}: {
  item: CampaignItem | null
  onClose: () => void
}) {
  const check = useLoad<BonusCheck | null>(
    () =>
      item
        ? teacherApi<BonusCheck>(
            "teacher/creator-bonus/check" + qs({ type: item.type, id: item.id })
          )
        : Promise.resolve(null),
    [item?.type, item?.id]
  )
  const c = check.data
  return (
    <Dialog open={!!item} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Bonus check: {item?.title}</DialogTitle>
          <DialogDescription>
            A bonus is claimed when you submit the item for review.
          </DialogDescription>
        </DialogHeader>
        <ErrorText>{check.error}</ErrorText>
        {check.loading && <Loading />}
        {c && !check.loading && (
          <div className="flex flex-col gap-3 text-sm">
            {c.active ? (
              <>
                <p>
                  {c.title}: {money(c.amount)}{" "}
                  {c.canClaim ? (
                    <Badge>Can claim</Badge>
                  ) : (
                    <Badge variant="secondary">Not yet</Badge>
                  )}
                </p>
                {c.reason && <p>{c.reason}</p>}
                {c.progress?.map((p) => (
                  <p key={p.label}>
                    {p.label}: {p.have} / {p.need}
                  </p>
                ))}
                {c.videos && (
                  <Table
                    rows={c.videos.map((v, i) => ({ ...v, i }))}
                    rowKey={(v) => v.i}
                    columns={[
                      { label: "Video", render: (v) => v.title },
                      { label: "Minutes", render: (v) => v.minutes },
                      {
                        label: "Counts",
                        render: (v) => (v.counted ? "Yes" : (v.reason ?? "No")),
                      },
                    ]}
                  />
                )}
              </>
            ) : (
              <p>No Creator Bonus is running right now.</p>
            )}
            {c.examOptions.map((o) => (
              <p key={o.campaignId}>
                {o.title}: {money(o.amount)}, {o.slotsLeft} of {o.totalSlots}{" "}
                slots left, ends {date(o.endsAt)}.{" "}
                {o.canClaim ? "Can claim." : o.reason}
              </p>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

function BonusTab() {
  const { data, error, loading } = useLoad(() =>
    teacherApi<BonusOverview>("teacher/creator-bonus/overview")
  )
  const [checking, setChecking] = useState<CampaignItem | null>(null)
  if (error) return <ErrorText>{error}</ErrorText>
  if (loading || !data) return <Loading />
  if (!data.campaign)
    return (
      <Section title="Creator Bonus">
        <p className="text-sm">
          No Creator Bonus campaign is running right now.
        </p>
      </Section>
    )
  return (
    <>
      <Section title={data.campaign.title}>
        <p className="text-sm text-muted-foreground">
          Started {date(data.campaign.startsAt)}. An item can be declined at
          most {data.campaign.maxDeclinesPerItem} times.
        </p>
        <StatGrid>
          <Stat label="Creator Bonus earned" value={money(data.earned)} />
          <Stat label="Exam Bonus earned" value={money(data.examEarned)} />
          {(["mock_test", "course"] as const).map((t) => (
            <Stat
              key={t}
              label={`${KIND_LABEL[t]} slots`}
              value={`${data.slots[t].used} / ${data.slots[t].limit}`}
              previous={`${data.slots[t].credited} credited, ${money(data.slots[t].amount)} each`}
            />
          ))}
        </StatGrid>
      </Section>
      {data.examCampaigns.length > 0 && (
        <Section title="Exam Bonus campaigns">
          <Table
            rows={data.examCampaigns}
            rowKey={(r) => r.id}
            columns={[
              { label: "Campaign", render: (r) => r.title },
              { label: "Exam", render: (r) => r.examName },
              { label: "Amount", render: (r) => money(r.amount) },
              {
                label: "Slots",
                render: (r) => `${r.slotsTaken} / ${r.totalSlots}`,
              },
              { label: "Yours", render: (r) => `${r.mine} / ${r.perTeacher}` },
              {
                label: "Needs",
                render: (r) =>
                  `${r.minTests} tests, ${r.minQuestions} questions`,
              },
              { label: "Ends", render: (r) => date(r.endsAt) },
            ]}
          />
        </Section>
      )}
      <Section title="Your items">
        <Table
          rows={data.items}
          rowKey={(r) => `${r.type}-${r.id}`}
          empty="No eligible items yet."
          columns={[
            {
              label: "Item",
              render: (r) => (
                <div className="flex flex-col gap-1">
                  <span className="font-medium">{r.title}</span>
                  <span className="text-xs text-muted-foreground">
                    {KIND_LABEL[r.type]}
                    {r.live ? ", live" : ""}
                    {r.inReview ? ", in review" : ""}
                  </span>
                </div>
              ),
            },
            { label: "State", render: (r) => <StatusBadge status={r.state} /> },
            {
              label: "Progress",
              render: (r) =>
                r.progress.map((p) => (
                  <div key={p.label} className="text-xs">
                    {p.label}: {p.have} / {p.need}
                  </div>
                )),
            },
            {
              label: "Notes",
              render: (r) => (
                <div className="flex flex-col gap-1 text-xs">
                  {r.note && <span>{r.note}</span>}
                  {r.examBonus && (
                    <span>
                      Exam Bonus open: {r.examBonus.title} (
                      {money(r.examBonus.amount)})
                    </span>
                  )}
                  {r.claimedExamBonus && (
                    <span>Claimed: {r.claimedExamBonus}</span>
                  )}
                  {r.uncountedVideos > 0 && (
                    <span>{r.uncountedVideos} videos do not count</span>
                  )}
                </div>
              ),
            },
            {
              label: "",
              render: (r) => (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setChecking(r)}
                >
                  Check
                </Button>
              ),
            },
          ]}
        />
      </Section>
      <CheckDialog item={checking} onClose={() => setChecking(null)} />
    </>
  )
}

export default function WalletPage() {
  const balance = useLoad(() => teacherApi<Balance>("teacher/earnings/balance"))
  return (
    <div>
      <PageTitle>Earnings and payouts</PageTitle>
      <Tabs defaultValue="balance">
        <TabsList className="flex-wrap">
          <TabsTrigger value="balance">Balance and earnings</TabsTrigger>
          <TabsTrigger value="withdrawals">Withdrawals</TabsTrigger>
          <TabsTrigger value="bank">Bank details</TabsTrigger>
          <TabsTrigger value="bonus">Creator Bonus</TabsTrigger>
        </TabsList>
        <TabsContent value="balance" className="pt-4">
          <BalanceTab balance={balance} />
        </TabsContent>
        <TabsContent value="withdrawals" className="pt-4">
          <WithdrawalsTab
            available={balance.data?.availableBalance ?? 0}
            onChanged={balance.reload}
          />
        </TabsContent>
        <TabsContent value="bank" className="pt-4">
          <BankTab />
        </TabsContent>
        <TabsContent value="bonus" className="pt-4">
          <BonusTab />
        </TabsContent>
      </Tabs>
    </div>
  )
}
