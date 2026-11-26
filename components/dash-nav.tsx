"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"

export type NavGroup = { group: string; links: [string, string][] }

export function DashNav({ groups }: { groups: NavGroup[] }) {
  const path = usePathname()
  const isActive = (href: string) =>
    href === "/dashboard" ? path === href : path.startsWith(href)

  return (
    <div className="flex flex-col gap-5">
      {groups.map(({ group, links }) => (
        <nav
          key={group || "main"}
          aria-label={group || "Main"}
          className="flex flex-col gap-0.5"
        >
          {group && (
            <span className="mb-1 px-3 text-xs font-semibold text-muted-foreground">
              {group}
            </span>
          )}
          {links.map(([href, label]) => (
            <Link
              key={href}
              href={href}
              aria-current={isActive(href) ? "page" : undefined}
              className={cn(
                "rounded-lg px-3 py-1.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/40",
                isActive(href)
                  ? "bg-accent font-semibold text-accent-foreground"
                  : "text-foreground/80 hover:bg-accent/60 hover:text-foreground"
              )}
            >
              {label}
            </Link>
          ))}
        </nav>
      ))}
    </div>
  )
}
