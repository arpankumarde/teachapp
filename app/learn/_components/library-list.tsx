"use client"

import Link from "next/link"
import { Empty } from "@/components/dash"
import { Badge } from "@/components/ui/badge"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from "@/components/ui/item"

export type LibraryRow = {
  key: string
  title: string
  kind: string
  detail?: string
  href: string
}

export function LibraryList({ rows }: { rows: LibraryRow[] }) {
  if (rows.length === 0) return <Empty>Nothing here yet.</Empty>
  return (
    <ItemGroup className="gap-2">
      {rows.map((r) => (
        <Item key={r.key} variant="outline" render={<Link href={r.href} />}>
          <ItemContent>
            <ItemTitle>{r.title}</ItemTitle>
            {r.detail && <ItemDescription>{r.detail}</ItemDescription>}
          </ItemContent>
          <ItemActions>
            <Badge variant="outline">{r.kind}</Badge>
          </ItemActions>
        </Item>
      ))}
    </ItemGroup>
  )
}
