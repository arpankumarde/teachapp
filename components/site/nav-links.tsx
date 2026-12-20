"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"

export function NavLinks({
  items,
  className,
  ...props
}: {
  items: { href: string; label: string }[]
  className?: string
  "aria-label": string
}) {
  const pathname = usePathname()
  if (!items.length) return null
  return (
    <nav className={cn("flex items-center gap-1", className)} {...props}>
      {items.map((item) => {
        const current =
          pathname === item.href || pathname.startsWith(`${item.href}/`)
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={current ? "page" : undefined}
            className={cn(
              "shrink-0 rounded-md px-3 py-2 text-[0.9375rem] font-medium whitespace-nowrap outline-none focus-visible:ring-3 focus-visible:ring-ring/40",
              current
                ? "bg-accent text-accent-foreground"
                : "text-foreground/80 hover:bg-muted hover:text-foreground"
            )}
          >
            {item.label}
          </Link>
        )
      })}
    </nav>
  )
}
