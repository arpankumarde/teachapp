"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import type { NavItem } from "@/components/site/shell"
import { cn } from "@/lib/utils"

export function PlayfulNav({
  items,
  className,
}: {
  items: NavItem[]
  className?: string
}) {
  const pathname = usePathname()
  if (!items.length) return null
  return (
    <nav
      aria-label="Store"
      className={cn(
        "flex [scrollbar-width:none] items-center gap-0.5 overflow-x-auto rounded-[0.875rem] border bg-muted p-1",
        className
      )}
    >
      {items.map((item) => {
        const current =
          pathname === item.href || pathname.startsWith(`${item.href}/`)
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={current ? "page" : undefined}
            className={cn(
              "flex h-9 shrink-0 items-center rounded-[0.625rem] px-3 text-[0.9375rem] font-semibold whitespace-nowrap transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:ring-inset",
              current
                ? "bg-paper-live text-paper-live-ink inset-ring inset-ring-paper-live-ink/20"
                : "hover:bg-card"
            )}
          >
            {item.label}
          </Link>
        )
      })}
    </nav>
  )
}
