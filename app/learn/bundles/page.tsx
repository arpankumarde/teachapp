"use client"

import Link from "next/link"
import { Empty, ErrorText, Loading, PageTitle, date } from "@/components/dash"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemGroup,
  ItemTitle,
} from "@/components/ui/item"
import { studentApi } from "@/lib/client"
import { AccessNote } from "../_components/access-note"
import { saleHref, useScope } from "../_lib/scope"
import { useStudentLoad } from "../_lib/student"

type Bundle = {
  id: number
  title: string
  slug: string
  enrolledAt: string | null
  accessExpiresAt: string | null
  teacherName: string
  courses: { id: number; title: string; completionPercentage?: number | null }[]
  mockTests: { id: number; title: string; isEnrolled: boolean }[]
  digitalProducts: { id: number; title: string; isPurchased: boolean }[]
}

type Row = {
  key: string
  title: string
  kind: string
  href: string | null
  note?: string
}

function rowsOf(b: Bundle): Row[] {
  return [
    ...b.courses.map((c) => ({
      key: `c${c.id}`,
      title: c.title,
      kind: "Course",
      href: `/learn/course/${c.id}`,
      note:
        c.completionPercentage != null
          ? `${Math.round(Number(c.completionPercentage))}% done`
          : undefined,
    })),
    ...b.mockTests.map((t) => ({
      key: `t${t.id}`,
      title: t.title,
      kind: "Test series",
      href: t.isEnrolled ? `/learn/test/${t.id}` : null,
    })),
    ...b.digitalProducts.map((p) => ({
      key: `n${p.id}`,
      title: p.title,
      kind: "Study notes",
      href: p.isPurchased ? `/learn/notes/${p.id}` : null,
    })),
  ]
}

export default function BundlesPage() {
  const scope = useScope()
  const { data, error, loading } = useStudentLoad(
    () => studentApi<{ enrolledBundles: Bundle[] }>("student/bundles/enrolled"),
    []
  )

  if (loading) return <Loading />
  if (error) return <ErrorText>{error}</ErrorText>

  const bundles = (data?.enrolledBundles ?? []).filter((b) =>
    scope.bundleIds
      ? scope.bundleIds.includes(b.id)
      : b.teacherName === scope.teacherName
  )

  return (
    <div className="flex flex-col gap-4">
      <PageTitle>My bundles</PageTitle>
      {bundles.length === 0 && (
        <Empty>You have no bundles from this site yet.</Empty>
      )}
      {bundles.map((b) => (
        <Card key={b.id}>
          <CardHeader>
            <CardTitle>{b.title}</CardTitle>
            <CardDescription>Joined {date(b.enrolledAt)}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <AccessNote
              expiresAt={b.accessExpiresAt}
              storeHref={saleHref(scope, "bundle", b)}
            />
            <ItemGroup className="gap-2">
              {rowsOf(b).map((r) => {
                const body = (
                  <>
                    <ItemContent>
                      <ItemTitle>{r.title}</ItemTitle>
                    </ItemContent>
                    <ItemActions>
                      {r.note && <Badge variant="secondary">{r.note}</Badge>}
                      <Badge variant="outline">{r.kind}</Badge>
                      {!r.href && (
                        <Badge variant="destructive">Not unlocked yet</Badge>
                      )}
                    </ItemActions>
                  </>
                )
                return r.href ? (
                  <Item
                    key={r.key}
                    size="sm"
                    variant="outline"
                    render={<Link href={r.href} />}
                  >
                    {body}
                  </Item>
                ) : (
                  <Item key={r.key} size="sm" variant="outline">
                    {body}
                  </Item>
                )
              })}
            </ItemGroup>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
