"use client"

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"
import { Progress } from "@/components/ui/progress"
import { Select } from "@/components/dash"

export type Kind =
  "mock_test" | "live_test" | "course" | "digital_product" | "bundle"

export const KIND_LABEL: Record<string, string> = {
  mock_test: "Test series",
  live_test: "Live test",
  course: "Course",
  digital_product: "Study notes",
  bundle: "Bundle",
  test: "Test series",
  product: "Study notes",
  series: "Test series",
  note: "Study notes",
  test_series: "Test series",
  study_notes: "Study notes",
}

export const KIND_HREF: Record<Kind, string> = {
  mock_test: "/dashboard/tests",
  live_test: "/dashboard/live-tests",
  course: "/dashboard/courses",
  digital_product: "/dashboard/notes",
  bundle: "/dashboard/bundles",
}

export type Pair = { current: number; previous: number }

export const pct = (n: number | null | undefined) =>
  n === null || n === undefined ? "-" : `${Math.round(n * 10) / 10}%`

export function Stat({
  label,
  value,
  previous,
}: {
  label: string
  value: React.ReactNode
  previous?: React.ReactNode
}) {
  return (
    <Card size="sm">
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle className="text-lg font-semibold">{value}</CardTitle>
      </CardHeader>
      {previous !== undefined && (
        <CardContent className="text-xs text-muted-foreground">
          Previous period: {previous}
        </CardContent>
      )}
    </Card>
  )
}

export function StatGrid({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
      {children}
    </div>
  )
}

const RANGES = [
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "90d", label: "Last 90 days" },
  { value: "12m", label: "Last 12 months" },
]

export function RangeSelect({
  value,
  onChange,
  withYear = true,
}: {
  value: string
  onChange: (v: string) => void
  withYear?: boolean
}) {
  return (
    <Select
      aria-label="Range"
      className="w-40"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      options={withYear ? RANGES : RANGES.slice(0, 3)}
    />
  )
}

const GOOD = [
  "completed",
  "verified",
  "paid",
  "credited",
  "published",
  "live",
  "finished",
]
const BAD = ["failed", "rejected", "cancelled", "refunded", "reversed", "final"]

export function StatusBadge({ status }: { status: string | null | undefined }) {
  if (!status) return <span>-</span>
  const s = status.toLowerCase()
  const variant = GOOD.includes(s)
    ? "default"
    : BAD.includes(s)
      ? "destructive"
      : "secondary"
  return <Badge variant={variant}>{status.replace(/_/g, " ")}</Badge>
}

export function Pager({
  page,
  pageSize,
  total,
  onPage,
}: {
  page: number
  pageSize: number
  total: number
  onPage: (p: number) => void
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize))
  if (pages <= 1) return null
  return (
    <Pagination>
      <PaginationContent>
        <PaginationItem>
          <PaginationPrevious
            href="#"
            aria-disabled={page <= 1}
            onClick={(e) => {
              e.preventDefault()
              if (page > 1) onPage(page - 1)
            }}
          />
        </PaginationItem>
        <PaginationItem className="px-2 text-sm">
          Page {page} of {pages}
        </PaginationItem>
        <PaginationItem>
          <PaginationNext
            href="#"
            aria-disabled={page >= pages}
            onClick={(e) => {
              e.preventDefault()
              if (page < pages) onPage(page + 1)
            }}
          />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  )
}

export function PercentBar({ value }: { value: number | null | undefined }) {
  if (value === null || value === undefined) return <span>-</span>
  return (
    <div className="flex min-w-28 items-center gap-2">
      <Progress className="flex-1" value={Math.min(100, Math.max(0, value))} />
      <span className="text-xs">{pct(value)}</span>
    </div>
  )
}

const COLORS = [
  "var(--chart-2)",
  "var(--chart-4)",
  "var(--chart-5)",
  "var(--chart-3)",
]

export function SeriesChart({
  data,
  xKey,
  series,
}: {
  data: object[]
  xKey: string
  series: { key: string; label: string }[]
}) {
  if (!data.length) return null
  const config: ChartConfig = Object.fromEntries(
    series.map((s, i) => [
      s.key,
      { label: s.label, color: COLORS[i % COLORS.length] },
    ])
  )
  return (
    <ChartContainer config={config} className="h-64 w-full">
      <BarChart
        data={data as Record<string, string | number>[]}
        accessibilityLayer
      >
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey={xKey}
          tickLine={false}
          axisLine={false}
          minTickGap={16}
        />
        <YAxis tickLine={false} axisLine={false} width={48} />
        <ChartTooltip content={<ChartTooltipContent />} />
        {series.length > 1 && <ChartLegend content={<ChartLegendContent />} />}
        {series.map((s) => (
          <Bar
            key={s.key}
            dataKey={s.key}
            fill={`var(--color-${s.key})`}
            radius={4}
          />
        ))}
      </BarChart>
    </ChartContainer>
  )
}
