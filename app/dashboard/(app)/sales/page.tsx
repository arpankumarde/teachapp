"use client"

import { useState } from "react"
import { qs, teacherApi } from "@/lib/client"
import {
  date,
  ErrorText,
  Loading,
  money,
  PageTitle,
  Section,
  Select,
  Table,
  useLoad,
} from "@/components/dash"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  KIND_LABEL,
  Pager,
  pct,
  PercentBar,
  RangeSelect,
  SeriesChart,
  Stat,
  StatGrid,
  StatusBadge,
  type Kind,
  type Pair,
} from "./_components/kit"

type Bucketed = { bucket: string }

type Summary = {
  trackingSince: string | null
  kpis: Record<
    | "net"
    | "gross"
    | "orders"
    | "freeOrders"
    | "averageOrderValue"
    | "refunds"
    | "refundRate"
    | "averageRating"
    | "reviews"
    | "visitors"
    | "views"
    | "paymentAttempts"
    | "paymentsPaid",
    Pair
  >
  series: (Bucketed & {
    net: number
    gross: number
    orders: number
    averageOrderValue: number
  })[]
}

type CouponSide = {
  orders: number
  gross: number
  net: number
  discount: number
}
type Sales = {
  totals: { gross: number; net: number; fee: number; orders: number }
  series: (Bucketed & {
    gross: number
    net: number
    fee: number
    orders: number
  })[]
  byKind: {
    kind: Kind
    gross: number
    net: number
    paidUnits: number
    freeUnits: number
  }[]
  coupons: {
    redemptions: number
    discount: number
    paidWithCode: CouponSide
    paidWithoutCode: CouponSide
    topCodes: {
      code: string
      ownCode: boolean
      redemptions: number
      gross: number
      discount: number
    }[]
  }
}

type ProductRow = {
  kind: Kind
  id: number
  title: string
  live: boolean
  visitors: number
  views: number
  conversion: number | null
  paidUnits: number
  freeUnits: number
  gross: number
  net: number
  refunds: number
  enrolments: number | null
  rating: number | null
  ratingCount: number
  completion: number | null
}
type Products = {
  page: number
  pageSize: number
  total: number
  kindCounts: Record<string, number>
  rows: ProductRow[]
}

type StudentsA = {
  totals: {
    enrolments: number
    activeLearners: number
    buyers: number
    repeatBuyers: number
  }
  series: (Bucketed & { enrolments: number; activeLearners: number })[]
  courses: {
    id: number
    title: string
    enrolments: number
    completed: number
    averageProgress: number
  }[]
  testSeries: {
    kind: "mock_test" | "live_test"
    id: number
    title: string
    started: number
    finished: number
    scores: number[]
    belowZero: number
  }[]
}

type PaymentCounts = {
  attempts: number
  paid: number
  failed: number
  abandoned: number
  pending: number
  refunded: number
  payers: number
  lostStudents: number
  lostAmount: number
}
type Payments = {
  current: PaymentCounts
  previous: PaymentCounts
  series: (Bucketed & { attempts: number; paid: number; unpaid: number })[]
  reasons: { reason: string; label: string; kind: string; attempts: number }[]
  failures: {
    orderId: number
    createdAt: string
    studentName: string
    summary: string
    amount: number
    status: string
    reasonLabel: string
    paidLater: boolean
  }[]
  failuresTotal: number
  page: number
  pageSize: number
}

type ReviewsA = {
  average: Pair
  count: Pair
  distribution: number[]
  trend: { month: string; average: number; count: number }[]
  latest: {
    id: number
    rating: number
    text: string | null
    reviewerName: string
    createdAt: string
    kind: string
    title: string
  }[]
}

type Breakdown = {
  key: string
  views: number
  visitors: number
  carts: number
  shares: number
  converted: number
}
type Academy = {
  trackingSince: string | null
  current: Omit<Breakdown, "key">
  previous: Omit<Breakdown, "key">
  series: (Bucketed & { views: number; visitors: number })[]
  byEntity: Breakdown[]
  sources: Breakdown[]
  devices: Breakdown[]
  campaigns: Breakdown[]
  sharePlatforms: Breakdown[]
  funnel: {
    visitors: number
    addedToCart: number
    startedPayment: number
    paid: number
  }
  lifetimeViews: Record<string, number>
}

function analytics<T>(path: string, params: Record<string, string | number>) {
  return teacherApi<T>(`teacher/analytics/${path}` + qs(params))
}

function SummaryTab({ range }: { range: string }) {
  const { data, error, loading } = useLoad(
    () => analytics<Summary>("summary", { range }),
    [range]
  )
  if (error) return <ErrorText>{error}</ErrorText>
  if (loading || !data) return <Loading />
  const k = data.kpis
  const p = (
    label: string,
    pair: Pair,
    fmt: (n: number) => string = String
  ) => (
    <Stat
      label={label}
      value={fmt(pair.current)}
      previous={fmt(pair.previous)}
    />
  )
  return (
    <>
      <Section>
        <StatGrid>
          {p("Net earnings", k.net, money)}
          {p("Gross sales", k.gross, money)}
          {p("Paid orders", k.orders)}
          {p("Free claims", k.freeOrders)}
          {p("Average order value", k.averageOrderValue, money)}
          {p("Refunds", k.refunds)}
          {p("Refund rate", k.refundRate, pct)}
          {p("Average rating", k.averageRating, (n) => n.toFixed(2))}
          {p("Reviews", k.reviews)}
          {p("Visitors", k.visitors)}
          {p("Page views", k.views)}
          {p("Payment attempts", k.paymentAttempts)}
          {p("Payments paid", k.paymentsPaid)}
        </StatGrid>
        {data.trackingSince && (
          <p className="text-xs text-muted-foreground">
            Visit tracking since {date(data.trackingSince)}
          </p>
        )}
      </Section>
      <Section title="Net and gross over time">
        <SeriesChart
          data={data.series}
          xKey="bucket"
          series={[
            { key: "net", label: "Net" },
            { key: "gross", label: "Gross" },
          ]}
        />
      </Section>
    </>
  )
}

function SalesTab({ range }: { range: string }) {
  const { data, error, loading } = useLoad(
    () => analytics<Sales>("sales", { range }),
    [range]
  )
  if (error) return <ErrorText>{error}</ErrorText>
  if (loading || !data) return <Loading />
  const side = (label: string, s: CouponSide) => ({ label, ...s })
  return (
    <>
      <Section>
        <StatGrid>
          <Stat label="Gross" value={money(data.totals.gross)} />
          <Stat label="Platform fee" value={money(data.totals.fee)} />
          <Stat label="Net" value={money(data.totals.net)} />
          <Stat label="Orders" value={data.totals.orders} />
        </StatGrid>
        <SeriesChart
          data={data.series}
          xKey="bucket"
          series={[
            { key: "net", label: "Net" },
            { key: "fee", label: "Fee" },
          ]}
        />
      </Section>
      <Section title="By content type">
        <Table
          rows={data.byKind}
          rowKey={(r) => r.kind}
          columns={[
            { label: "Type", render: (r) => KIND_LABEL[r.kind] },
            { label: "Gross", render: (r) => money(r.gross) },
            { label: "Net", render: (r) => money(r.net) },
            { label: "Paid units", render: (r) => r.paidUnits },
            { label: "Free units", render: (r) => r.freeUnits },
          ]}
        />
      </Section>
      <Section title="Promo codes">
        <p className="text-sm">
          {data.coupons.redemptions} redemptions, {money(data.coupons.discount)}{" "}
          total discount
        </p>
        <Table
          rows={[
            side("Paid with a code", data.coupons.paidWithCode),
            side("Paid without a code", data.coupons.paidWithoutCode),
          ]}
          rowKey={(r) => r.label}
          columns={[
            { label: "", render: (r) => r.label },
            { label: "Orders", render: (r) => r.orders },
            { label: "Gross", render: (r) => money(r.gross) },
            { label: "Net", render: (r) => money(r.net) },
            { label: "Discount", render: (r) => money(r.discount) },
          ]}
        />
        <Table
          rows={data.coupons.topCodes}
          rowKey={(r) => r.code}
          empty="No codes used in this period."
          columns={[
            {
              label: "Code",
              render: (r) => (
                <span className="flex items-center gap-2">
                  {r.code}
                  {!r.ownCode && <Badge variant="secondary">Platform</Badge>}
                </span>
              ),
            },
            { label: "Redemptions", render: (r) => r.redemptions },
            { label: "Gross", render: (r) => money(r.gross) },
            { label: "Discount", render: (r) => money(r.discount) },
          ]}
        />
      </Section>
    </>
  )
}

const PRODUCT_SORTS = [
  "net",
  "gross",
  "visitors",
  "conversion",
  "paidUnits",
  "freeUnits",
  "refunds",
  "enrolments",
  "rating",
  "completion",
  "title",
]

function ProductsTab({ range }: { range: string }) {
  const [kind, setKind] = useState("all")
  const [sort, setSort] = useState("net")
  const [dir, setDir] = useState("desc")
  const [page, setPage] = useState(1)
  const { data, error, loading } = useLoad(
    () => analytics<Products>("products", { range, kind, sort, dir, page }),
    [range, kind, sort, dir, page]
  )
  return (
    <Section>
      <div className="flex flex-wrap gap-2">
        <Select
          aria-label="Type"
          className="w-48"
          value={kind}
          onChange={(e) => {
            setKind(e.target.value)
            setPage(1)
          }}
          options={[
            "all",
            "mock_test",
            "live_test",
            "course",
            "digital_product",
            "bundle",
          ].map((k) => ({
            value: k,
            label: `${k === "all" ? "All types" : KIND_LABEL[k]}${
              data?.kindCounts?.[k] !== undefined
                ? ` (${data.kindCounts[k]})`
                : ""
            }`,
          }))}
        />
        <Select
          aria-label="Sort by"
          className="w-40"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          options={PRODUCT_SORTS.map((s) => ({
            value: s,
            label: `Sort: ${s}`,
          }))}
        />
        <Select
          aria-label="Direction"
          className="w-36"
          value={dir}
          onChange={(e) => setDir(e.target.value)}
          options={[
            { value: "desc", label: "Descending" },
            { value: "asc", label: "Ascending" },
          ]}
        />
      </div>
      <ErrorText>{error}</ErrorText>
      {loading && !data && <Loading />}
      {data && (
        <>
          <Table
            rows={data.rows}
            rowKey={(r) => `${r.kind}-${r.id}`}
            empty="No items."
            columns={[
              {
                label: "Item",
                render: (r) => (
                  <div className="flex flex-col gap-1">
                    <span className="font-medium">{r.title}</span>
                    <span className="flex gap-1">
                      <Badge variant="outline">{KIND_LABEL[r.kind]}</Badge>
                      {r.live && <Badge>Live</Badge>}
                    </span>
                  </div>
                ),
              },
              {
                label: "Visitors",
                render: (r) => `${r.visitors} (${r.views} views)`,
              },
              { label: "Conversion", render: (r) => pct(r.conversion) },
              {
                label: "Paid / free",
                render: (r) => `${r.paidUnits} / ${r.freeUnits}`,
              },
              { label: "Net", render: (r) => money(r.net) },
              { label: "Gross", render: (r) => money(r.gross) },
              { label: "Refunds", render: (r) => r.refunds },
              { label: "Enrolments", render: (r) => r.enrolments ?? "-" },
              {
                label: "Rating",
                render: (r) =>
                  r.rating === null
                    ? "-"
                    : `${r.rating.toFixed(1)} (${r.ratingCount})`,
              },
              {
                label: "Completion",
                render: (r) => <PercentBar value={r.completion} />,
              },
            ]}
          />
          <Pager
            page={data.page}
            pageSize={data.pageSize}
            total={data.total}
            onPage={setPage}
          />
        </>
      )}
    </Section>
  )
}

function StudentsTab({ range }: { range: string }) {
  const { data, error, loading } = useLoad(
    () => analytics<StudentsA>("students", { range }),
    [range]
  )
  if (error) return <ErrorText>{error}</ErrorText>
  if (loading || !data) return <Loading />
  return (
    <>
      <Section>
        <StatGrid>
          <Stat label="Enrolments" value={data.totals.enrolments} />
          <Stat label="Active learners" value={data.totals.activeLearners} />
          <Stat label="Buyers" value={data.totals.buyers} />
          <Stat label="Repeat buyers" value={data.totals.repeatBuyers} />
        </StatGrid>
        <SeriesChart
          data={data.series}
          xKey="bucket"
          series={[
            { key: "enrolments", label: "Enrolments" },
            { key: "activeLearners", label: "Active learners" },
          ]}
        />
      </Section>
      <Section title="Course completion (all time)">
        <Table
          rows={data.courses}
          rowKey={(r) => r.id}
          empty="No courses."
          columns={[
            { label: "Course", render: (r) => r.title },
            { label: "Enrolments", render: (r) => r.enrolments },
            { label: "Completed", render: (r) => r.completed },
            {
              label: "Average progress",
              render: (r) => <PercentBar value={r.averageProgress} />,
            },
          ]}
        />
      </Section>
      <Section title="Test papers started in this period">
        <Table
          rows={data.testSeries}
          rowKey={(r) => `${r.kind}-${r.id}`}
          empty="No papers started."
          columns={[
            { label: "Title", render: (r) => r.title },
            { label: "Type", render: (r) => KIND_LABEL[r.kind] },
            { label: "Started", render: (r) => r.started },
            { label: "Finished", render: (r) => r.finished },
            {
              label: "Score spread (0-9% ... 90-100%)",
              render: (r) => r.scores.join(" / "),
            },
            { label: "Below zero", render: (r) => r.belowZero },
          ]}
        />
      </Section>
    </>
  )
}

function PaymentsTab({ range }: { range: string }) {
  const [page, setPage] = useState(1)
  const { data, error, loading } = useLoad(
    () => analytics<Payments>("payments", { range, page }),
    [range, page]
  )
  if (error) return <ErrorText>{error}</ErrorText>
  if (!data) return <Loading />
  const c = data.current
  const prev = data.previous
  return (
    <>
      <Section>
        <StatGrid>
          <Stat label="Attempts" value={c.attempts} previous={prev.attempts} />
          <Stat label="Paid" value={c.paid} previous={prev.paid} />
          <Stat label="Failed" value={c.failed} previous={prev.failed} />
          <Stat
            label="Abandoned"
            value={c.abandoned}
            previous={prev.abandoned}
          />
          <Stat label="Pending" value={c.pending} previous={prev.pending} />
          <Stat label="Refunded" value={c.refunded} previous={prev.refunded} />
          <Stat label="Payers" value={c.payers} previous={prev.payers} />
          <Stat
            label="Lost students"
            value={c.lostStudents}
            previous={prev.lostStudents}
          />
          <Stat
            label="Lost amount"
            value={money(c.lostAmount)}
            previous={money(prev.lostAmount)}
          />
        </StatGrid>
        <SeriesChart
          data={data.series}
          xKey="bucket"
          series={[
            { key: "paid", label: "Paid" },
            { key: "unpaid", label: "Unpaid" },
          ]}
        />
      </Section>
      <Section title="Why payments did not go through">
        <Table
          rows={data.reasons}
          rowKey={(r) => r.reason}
          empty="No failed payments."
          columns={[
            { label: "Reason", render: (r) => r.label },
            { label: "Kind", render: (r) => <StatusBadge status={r.kind} /> },
            { label: "Attempts", render: (r) => r.attempts },
          ]}
        />
      </Section>
      <Section title="Failed and abandoned attempts">
        {loading && <Loading />}
        <Table
          rows={data.failures}
          rowKey={(r) => r.orderId}
          empty="None in this period."
          columns={[
            { label: "Date", render: (r) => date(r.createdAt) },
            { label: "Student", render: (r) => r.studentName },
            { label: "Items", render: (r) => r.summary },
            { label: "Amount", render: (r) => money(r.amount) },
            {
              label: "Status",
              render: (r) => <StatusBadge status={r.status} />,
            },
            { label: "Reason", render: (r) => r.reasonLabel },
            {
              label: "Paid later",
              render: (r) =>
                r.paidLater ? (
                  <Badge>Yes</Badge>
                ) : (
                  <Badge variant="outline">No</Badge>
                ),
            },
          ]}
        />
        <Pager
          page={data.page}
          pageSize={data.pageSize}
          total={data.failuresTotal}
          onPage={setPage}
        />
      </Section>
    </>
  )
}

function ReviewsTab({ range }: { range: string }) {
  const { data, error, loading } = useLoad(
    () => analytics<ReviewsA>("reviews", { range }),
    [range]
  )
  if (error) return <ErrorText>{error}</ErrorText>
  if (loading || !data) return <Loading />
  return (
    <>
      <Section>
        <StatGrid>
          <Stat
            label="Average rating"
            value={data.average.current.toFixed(2)}
            previous={data.average.previous.toFixed(2)}
          />
          <Stat
            label="Reviews"
            value={data.count.current}
            previous={data.count.previous}
          />
        </StatGrid>
        <SeriesChart
          data={data.distribution.map((n, i) => ({
            stars: `${i + 1} star`,
            reviews: n,
          }))}
          xKey="stars"
          series={[{ key: "reviews", label: "Reviews" }]}
        />
      </Section>
      <Section title="Monthly trend">
        <Table
          rows={data.trend}
          rowKey={(r) => r.month}
          empty="No reviews yet."
          columns={[
            { label: "Month", render: (r) => r.month },
            { label: "Average", render: (r) => r.average.toFixed(2) },
            { label: "Reviews", render: (r) => r.count },
          ]}
        />
      </Section>
      <Section title="Latest">
        <Table
          rows={data.latest}
          rowKey={(r) => r.id}
          empty="No reviews in this period."
          columns={[
            { label: "Rating", render: (r) => `${r.rating} / 5` },
            { label: "Review", render: (r) => r.text || "-" },
            { label: "By", render: (r) => r.reviewerName },
            { label: "On", render: (r) => `${KIND_LABEL[r.kind]}: ${r.title}` },
            { label: "Date", render: (r) => date(r.createdAt) },
          ]}
        />
      </Section>
    </>
  )
}

function BreakdownTable({ title, rows }: { title: string; rows: Breakdown[] }) {
  return (
    <Section title={title}>
      <Table
        rows={rows}
        rowKey={(r) => r.key}
        empty="No data."
        columns={[
          { label: "Key", render: (r) => r.key.replace(/_/g, " ") },
          { label: "Visitors", render: (r) => r.visitors },
          { label: "Views", render: (r) => r.views },
          { label: "Carts", render: (r) => r.carts },
          { label: "Shares", render: (r) => r.shares },
          { label: "Converted", render: (r) => r.converted },
        ]}
      />
    </Section>
  )
}

function AcademyTab({ range }: { range: string }) {
  const { data, error, loading } = useLoad(
    () => analytics<Academy>("academy", { range }),
    [range]
  )
  if (error) return <ErrorText>{error}</ErrorText>
  if (loading || !data) return <Loading />
  const c = data.current
  const p = data.previous
  return (
    <>
      <Section>
        <StatGrid>
          <Stat label="Visitors" value={c.visitors} previous={p.visitors} />
          <Stat label="Views" value={c.views} previous={p.views} />
          <Stat label="Added to cart" value={c.carts} previous={p.carts} />
          <Stat label="Shares" value={c.shares} previous={p.shares} />
          <Stat label="Converted" value={c.converted} previous={p.converted} />
        </StatGrid>
        <SeriesChart
          data={data.series}
          xKey="bucket"
          series={[
            { key: "visitors", label: "Visitors" },
            { key: "views", label: "Views" },
          ]}
        />
        {data.trackingSince && (
          <p className="text-xs text-muted-foreground">
            Visit tracking since {date(data.trackingSince)}
          </p>
        )}
      </Section>
      <Section title="Funnel">
        <StatGrid>
          <Stat label="Visitors" value={data.funnel.visitors} />
          <Stat label="Added to cart" value={data.funnel.addedToCart} />
          <Stat label="Started payment" value={data.funnel.startedPayment} />
          <Stat label="Paid" value={data.funnel.paid} />
        </StatGrid>
      </Section>
      <BreakdownTable title="By page type" rows={data.byEntity} />
      <BreakdownTable title="Traffic sources" rows={data.sources} />
      <BreakdownTable title="Devices" rows={data.devices} />
      <BreakdownTable title="Campaigns" rows={data.campaigns} />
      <BreakdownTable title="Share buttons" rows={data.sharePlatforms} />
      <Section title="Lifetime page loads">
        <Table
          rows={Object.entries(data.lifetimeViews)}
          rowKey={([k]) => k}
          columns={[
            { label: "Type", render: ([k]) => KIND_LABEL[k] ?? k },
            { label: "Views", render: ([, v]) => v },
          ]}
        />
      </Section>
    </>
  )
}

const TABS = [
  ["summary", "Summary", SummaryTab],
  ["sales", "Sales", SalesTab],
  ["products", "Products", ProductsTab],
  ["students", "Students", StudentsTab],
  ["payments", "Payments", PaymentsTab],
  ["reviews", "Reviews", ReviewsTab],
  ["academy", "Academy traffic", AcademyTab],
] as const

export default function SalesPage() {
  const [range, setRange] = useState("30d")
  return (
    <div>
      <PageTitle actions={<RangeSelect value={range} onChange={setRange} />}>
        Sales and analytics
      </PageTitle>
      <Tabs defaultValue="summary">
        <TabsList className="flex-wrap">
          {TABS.map(([v, label]) => (
            <TabsTrigger key={v} value={v}>
              {label}
            </TabsTrigger>
          ))}
        </TabsList>
        {TABS.map(([v, , Comp]) => (
          <TabsContent key={v} value={v} className="pt-4">
            <Comp range={range} />
          </TabsContent>
        ))}
      </Tabs>
    </div>
  )
}
