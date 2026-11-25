"use client"

import { useState } from "react"
import { qs, teacherApi } from "@/lib/client"
import {
  date,
  ErrorText,
  LinkButton,
  Loading,
  money,
  PageTitle,
  Section,
  Table,
  useLoad,
} from "@/components/dash"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from "@/components/ui/item"
import {
  KIND_HREF,
  KIND_LABEL,
  RangeSelect,
  SeriesChart,
  Stat,
  StatGrid,
  StatusBadge,
  type Kind,
  type Pair,
} from "./sales/_components/kit"

type StageItem = {
  kind: Kind
  id: number
  title: string
  at: string
  note: string | null
}

type Overview = {
  attention: {
    reviewsPendingTests: number
    reviewsPendingCourses: number
    reviewsPendingProducts: number
    reviewsPendingBundles: number
    reviewsPendingLiveTests: number
    withdrawalsPending: number
    withdrawalsPendingAmount: number
    supportUnread: number
    prizesUndistributed: number
    liveTestsSoon: number
    subscriptionExpiring: number
    bankStatus: "missing" | "pending" | "verified" | "rejected"
  }
  kpis: Record<
    "earnings" | "grossSales" | "sales" | "buyers" | "enrollments" | "attempts",
    Pair
  >
  daily: {
    day: string
    earnings: number
    sales: number
    enrollments: number
    attempts: number
  }[]
  topSellers: {
    kind: Kind
    itemId: number | null
    title: string
    units: number
    earnings: number
  }[]
  recentSales: {
    orderId: number
    amount: number
    status: string
    createdAt: string
    studentName: string
    summary: string
  }[]
  totals: {
    students: number
    followers: number
    publishedTests: number
    draftTests: number
    publishedCourses: number
    draftCourses: number
    publishedProducts: number
    draftProducts: number
    publishedBundles: number
    draftBundles: number
    activeLiveTests: number
    lifetimeEarnings: number
    availableBalance: number
  }
  lastDraft: StageItem | null
  inReview: StageItem[]
  rejected: StageItem[]
}

type Stats = {
  monthlyEarnings: { month: string; year: number; earnings: number }[]
  recentSponsored: {
    id: number
    studentName: string
    contentTitle: string
    enrolledAt: string | null
  }[]
}

type LatestReviews = {
  reviews: {
    id: number
    rating: number
    reviewText: string | null
    reviewerName: string
    createdAt: string | null
    mockTestTitle: string
  }[]
}

type Manager = {
  manager: { name: string; email: string; avatarUrl: string | null } | null
}

function StageList({ title, items }: { title: string; items: StageItem[] }) {
  if (!items.length) return null
  return (
    <Section title={title}>
      <ItemGroup className="gap-2">
        {items.map((i) => (
          <Item key={`${i.kind}-${i.id}`} variant="outline" size="sm">
            <ItemContent>
              <ItemTitle>{i.title}</ItemTitle>
              <ItemDescription>
                {KIND_LABEL[i.kind]} - {date(i.at)}
              </ItemDescription>
              {i.note && (
                <p className="text-sm text-destructive">Note: {i.note}</p>
              )}
            </ItemContent>
            <ItemActions>
              <LinkButton href={KIND_HREF[i.kind]}>Open</LinkButton>
            </ItemActions>
          </Item>
        ))}
      </ItemGroup>
    </Section>
  )
}

export default function DashboardHome() {
  const [range, setRange] = useState("30d")
  const overview = useLoad(
    () => teacherApi<Overview>("teacher/dashboard/overview" + qs({ range })),
    [range]
  )
  const stats = useLoad(() => teacherApi<Stats>("teacher/dashboard/stats"))
  const latest = useLoad(() =>
    teacherApi<LatestReviews>("teacher/reviews/latest")
  )
  const manager = useLoad(() =>
    teacherApi<Manager>("teacher/relationship-manager")
  )
  const o = overview.data
  const pendingReviews = o
    ? o.attention.reviewsPendingTests +
      o.attention.reviewsPendingCourses +
      o.attention.reviewsPendingProducts +
      o.attention.reviewsPendingBundles +
      o.attention.reviewsPendingLiveTests
    : 0

  return (
    <div>
      <PageTitle
        actions={
          <RangeSelect value={range} onChange={setRange} withYear={false} />
        }
      >
        Overview
      </PageTitle>

      <ErrorText>{overview.error}</ErrorText>
      {overview.loading && !o && <Loading />}

      {o && (
        <>
          <Section title="This period">
            <StatGrid>
              <Stat
                label="Earnings (net)"
                value={money(o.kpis.earnings.current)}
                previous={money(o.kpis.earnings.previous)}
              />
              <Stat
                label="Gross sales"
                value={money(o.kpis.grossSales.current)}
                previous={money(o.kpis.grossSales.previous)}
              />
              <Stat
                label="Sales"
                value={o.kpis.sales.current}
                previous={o.kpis.sales.previous}
              />
              <Stat
                label="Buyers"
                value={o.kpis.buyers.current}
                previous={o.kpis.buyers.previous}
              />
              <Stat
                label="Enrolments"
                value={o.kpis.enrollments.current}
                previous={o.kpis.enrollments.previous}
              />
              <Stat
                label="Test attempts"
                value={o.kpis.attempts.current}
                previous={o.kpis.attempts.previous}
              />
            </StatGrid>
            <SeriesChart
              data={o.daily}
              xKey="day"
              series={[{ key: "earnings", label: "Earnings" }]}
            />
          </Section>

          <Section title="Needs attention">
            <ItemGroup className="gap-2">
              <Item variant="outline" size="sm">
                <ItemContent>
                  <ItemTitle>
                    Bank details <StatusBadge status={o.attention.bankStatus} />
                  </ItemTitle>
                </ItemContent>
                <ItemActions>
                  <LinkButton href="/dashboard/wallet">Manage</LinkButton>
                </ItemActions>
              </Item>
              <Item variant="outline" size="sm">
                <ItemContent>
                  <ItemTitle>
                    Pending withdrawals: {o.attention.withdrawalsPending}
                  </ItemTitle>
                  <ItemDescription>
                    {money(o.attention.withdrawalsPendingAmount)}
                  </ItemDescription>
                </ItemContent>
              </Item>
              <Item variant="outline" size="sm">
                <ItemContent>
                  <ItemTitle>Waiting on review: {pendingReviews}</ItemTitle>
                  <ItemDescription>
                    {o.attention.reviewsPendingTests} test series,{" "}
                    {o.attention.reviewsPendingCourses} courses,{" "}
                    {o.attention.reviewsPendingProducts} study notes,{" "}
                    {o.attention.reviewsPendingBundles} bundles,{" "}
                    {o.attention.reviewsPendingLiveTests} live tests
                  </ItemDescription>
                </ItemContent>
              </Item>
              <Item variant="outline" size="sm">
                <ItemContent>
                  <ItemTitle>
                    Unread support replies: {o.attention.supportUnread}
                  </ItemTitle>
                </ItemContent>
                <ItemActions>
                  <LinkButton href="/dashboard/support">Support</LinkButton>
                </ItemActions>
              </Item>
              <Item variant="outline" size="sm">
                <ItemContent>
                  <ItemTitle>
                    Live tests starting soon: {o.attention.liveTestsSoon}
                  </ItemTitle>
                  <ItemDescription>
                    Prizes not distributed: {o.attention.prizesUndistributed}
                  </ItemDescription>
                </ItemContent>
              </Item>
              {o.attention.subscriptionExpiring > 0 && (
                <Item variant="outline" size="sm">
                  <ItemContent>
                    <ItemTitle>Your plan is expiring soon</ItemTitle>
                  </ItemContent>
                  <ItemActions>
                    <LinkButton href="/dashboard/plan">Renew</LinkButton>
                  </ItemActions>
                </Item>
              )}
            </ItemGroup>
          </Section>

          <Section title="Totals">
            <StatGrid>
              <Stat label="Students" value={o.totals.students} />
              <Stat label="Followers" value={o.totals.followers} />
              <Stat
                label="Lifetime earnings"
                value={money(o.totals.lifetimeEarnings)}
              />
              <Stat
                label="Available balance"
                value={money(o.totals.availableBalance)}
              />
              <Stat
                label="Test series (live / draft)"
                value={`${o.totals.publishedTests} / ${o.totals.draftTests}`}
              />
              <Stat
                label="Courses (live / draft)"
                value={`${o.totals.publishedCourses} / ${o.totals.draftCourses}`}
              />
              <Stat
                label="Study notes (live / draft)"
                value={`${o.totals.publishedProducts} / ${o.totals.draftProducts}`}
              />
              <Stat
                label="Bundles (live / draft)"
                value={`${o.totals.publishedBundles} / ${o.totals.draftBundles}`}
              />
              <Stat
                label="Active live tests"
                value={o.totals.activeLiveTests}
              />
            </StatGrid>
          </Section>

          {o.lastDraft && (
            <StageList title="Continue your draft" items={[o.lastDraft]} />
          )}
          <StageList title="In review" items={o.inReview} />
          <StageList title="Sent back" items={o.rejected} />

          <Section title="Recent sales">
            <Table
              rows={o.recentSales}
              rowKey={(r) => r.orderId}
              empty="No sales yet."
              columns={[
                { label: "Date", render: (r) => date(r.createdAt) },
                { label: "Student", render: (r) => r.studentName },
                { label: "Items", render: (r) => r.summary },
                { label: "Amount", render: (r) => money(r.amount) },
                {
                  label: "Status",
                  render: (r) => <StatusBadge status={r.status} />,
                },
              ]}
            />
            <div>
              <LinkButton href="/dashboard/sales">
                Sales and analytics
              </LinkButton>
            </div>
          </Section>

          <Section title="Top sellers">
            <Table
              rows={o.topSellers}
              rowKey={(r) => `${r.kind}-${r.itemId}-${r.title}`}
              empty="No sales in this period."
              columns={[
                { label: "Type", render: (r) => KIND_LABEL[r.kind] },
                { label: "Title", render: (r) => r.title },
                { label: "Units", render: (r) => r.units },
                { label: "Earnings", render: (r) => money(r.earnings) },
              ]}
            />
          </Section>
        </>
      )}

      <Section title="Monthly earnings">
        <ErrorText>{stats.error}</ErrorText>
        {stats.data && (
          <SeriesChart
            data={stats.data.monthlyEarnings.map((m) => ({
              month: `${m.month} ${m.year}`,
              earnings: m.earnings,
            }))}
            xKey="month"
            series={[{ key: "earnings", label: "Earnings" }]}
          />
        )}
      </Section>

      <Section title="Recently sponsored students">
        <ErrorText>{stats.error}</ErrorText>
        {stats.data && (
          <Table
            rows={stats.data.recentSponsored}
            rowKey={(r) => r.id}
            empty="No sponsored students yet."
            columns={[
              { label: "Student", render: (r) => r.studentName },
              { label: "Item", render: (r) => r.contentTitle },
              { label: "Enrolled", render: (r) => date(r.enrolledAt) },
            ]}
          />
        )}
      </Section>

      <Section title="Latest reviews">
        <ErrorText>{latest.error}</ErrorText>
        {latest.data && (
          <Table
            rows={latest.data.reviews}
            rowKey={(r) => r.id}
            empty="No reviews yet."
            columns={[
              { label: "Rating", render: (r) => `${r.rating} / 5` },
              { label: "Review", render: (r) => r.reviewText || "-" },
              { label: "By", render: (r) => r.reviewerName },
              { label: "On", render: (r) => r.mockTestTitle },
              { label: "Date", render: (r) => date(r.createdAt) },
            ]}
          />
        )}
        <div>
          <LinkButton href="/dashboard/reviews">All reviews</LinkButton>
        </div>
      </Section>

      <Section title="Your relationship manager">
        <ErrorText>{manager.error}</ErrorText>
        {manager.data &&
          (manager.data.manager ? (
            <Item variant="outline" size="sm">
              <ItemContent>
                <ItemTitle>{manager.data.manager.name}</ItemTitle>
                <ItemDescription>
                  <a
                    className="underline"
                    href={`mailto:${manager.data.manager.email}`}
                  >
                    {manager.data.manager.email}
                  </a>
                </ItemDescription>
              </ItemContent>
            </Item>
          ) : (
            <p className="text-sm">No relationship manager assigned yet.</p>
          ))}
      </Section>
    </div>
  )
}
