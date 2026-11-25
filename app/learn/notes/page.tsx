"use client"

import Link from "next/link"
import { Empty, ErrorText, Loading, PageTitle, date } from "@/components/dash"
import { Badge } from "@/components/ui/badge"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from "@/components/ui/item"
import { studentApi } from "@/lib/client"
import { useScope } from "../_lib/scope"
import { useStudentLoad } from "../_lib/student"
import type { Purchase } from "../_lib/types"

export default function NotesPage() {
  const scope = useScope()
  const { data, error, loading } = useStudentLoad(
    () =>
      studentApi<{ purchases: Purchase[] }>(
        "student/shop/purchases?page=1&limit=100"
      ),
    []
  )

  if (loading) return <Loading />
  if (error) return <ErrorText>{error}</ErrorText>

  const rows = (data?.purchases ?? []).filter((p) =>
    scope.productIds.includes(p.productId)
  )

  return (
    <div className="flex flex-col gap-4">
      <PageTitle>Study notes</PageTitle>
      {rows.length === 0 ? (
        <Empty>You have no study notes from this site yet.</Empty>
      ) : (
        <ItemGroup className="gap-2">
          {rows.map((p) => (
            <Item
              key={p.purchaseId}
              variant="outline"
              render={<Link href={`/learn/notes/${p.productId}`} />}
            >
              <ItemContent>
                <ItemTitle>{p.title}</ItemTitle>
                <ItemDescription>Bought {date(p.purchasedAt)}</ItemDescription>
              </ItemContent>
              <ItemActions>
                {p.fileCount > 1 && (
                  <Badge variant="outline">{p.fileCount} files</Badge>
                )}
                {p.allowDownload && (
                  <Badge variant="secondary">Downloadable</Badge>
                )}
              </ItemActions>
            </Item>
          ))}
        </ItemGroup>
      )}
    </div>
  )
}
