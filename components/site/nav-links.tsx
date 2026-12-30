"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import type { SiteLink } from "@/lib/appearance"
import { cn } from "@/lib/utils"

export function NavLinks({
  items,
  className,
  ...props
}: {
  items: SiteLink[]
  className?: string
  "aria-label": string
}) {
  const pathname = usePathname()
  if (!items.length) return null
  return (
    <nav className={cn("flex items-stretch gap-5", className)} {...props}>
      {items.map((item) => {
        const current =
          pathname === item.href || pathname.startsWith(`${item.href}/`)
        return (
          <Link
            key={item.id}
            href={item.href}
            aria-current={current ? "page" : undefined}
            className={cn(
              "flex shrink-0 items-center border-y-[3px] border-transparent text-base font-medium whitespace-nowrap outline-none focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:ring-inset",
              current
                ? "border-b-primary font-semibold text-primary"
                : "hover:border-b-input"
            )}
          >
            {item.label}
          </Link>
        )
      })}
    </nav>
  )
}
