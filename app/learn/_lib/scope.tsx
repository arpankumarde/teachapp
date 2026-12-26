"use client"

import { createContext, useContext } from "react"
import type { Item } from "@/lib/product"

// This site's teacher and the ids of their public items, read once by the
// /learn layout so client pages can keep lists to this teacher's products.
export type Scope = {
  teacherId: number
  teacherName: string
  courseIds: number[]
  testIds: number[]
  liveIds: number[]
  productIds: number[]
  bundleIds: number[] | null
  // Test series on sale here, for students who took a free test inside one.
  series: Pick<Item, "id" | "slug" | "title" | "totalTests">[]
  liveTitles: string[]
}

const ON_SALE = {
  test: "testIds",
  course: "courseIds",
  notes: "productIds",
  bundle: "bundleIds",
} as const

// The item's product page, or null when it is not on sale on this site.
export function saleHref(
  scope: Scope,
  kind: keyof typeof ON_SALE,
  item: { id: number; slug: string }
) {
  return scope[ON_SALE[kind]]?.includes(item.id)
    ? `/${kind}/${encodeURIComponent(item.slug)}`
    : null
}

const ScopeContext = createContext<Scope | null>(null)

export function ScopeProvider({
  scope,
  children,
}: {
  scope: Scope
  children: React.ReactNode
}) {
  return <ScopeContext value={scope}>{children}</ScopeContext>
}

export function useScope() {
  const scope = useContext(ScopeContext)
  if (!scope) throw new Error("useScope must be used inside /learn")
  return scope
}
