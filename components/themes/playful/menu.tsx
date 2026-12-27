"use client"

import {
  Info,
  LayoutDashboard,
  LogIn,
  LogOut,
  Mail,
  Menu,
  Newspaper,
  Search,
  type LucideIcon,
} from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState } from "react"
import { logout } from "@/app/actions"
import { SectionIcon } from "@/components/site/section-icon"
import type { NavItem } from "@/components/site/shell"
import type { Tone } from "@/components/site/tone"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { cn } from "@/lib/utils"
import { PALETTE } from "./tones"

// The paper colour and icon of each store page. Any other page gets a plain icon.
const SECTION_OF: Record<string, Tone> = {
  "/courses": "course",
  "/test-series": "test",
  "/live-tests": "live",
  "/study-notes": "notes",
  "/bundles": "bundle",
  "/free": "free",
}

function isCurrent(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`)
}

// The store's links on phones and tablets, behind a button in the header.
export function PlayfulMenu({
  items,
  signedIn,
  showSearch,
  className,
}: {
  items: NavItem[]
  signedIn: boolean
  showSearch: boolean
  className?: string
}) {
  const pathname = usePathname()
  // The page the menu was opened on, so that going to another page closes it.
  const [openOn, setOpenOn] = useState<string | null>(null)
  const close = () => setOpenOn(null)

  const more: (NavItem & { icon: LucideIcon })[] = [
    ...(showSearch
      ? [{ href: "/shop", label: "Search the store", icon: Search }]
      : []),
    { href: "/about", label: "About", icon: Info },
    { href: "/contact", label: "Contact", icon: Mail },
  ]

  const row = (item: NavItem, icon: React.ReactNode, tone?: Tone) => {
    const current = isCurrent(pathname, item.href)
    return (
      <li key={item.href} className={PALETTE[tone ?? "test"]}>
        <Link
          href={item.href}
          onClick={close}
          aria-current={current ? "page" : undefined}
          className={cn(
            "flex min-h-12 items-center gap-3 rounded-xl px-2 py-1.5 text-base font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/40",
            current ? "bg-(--tone) text-(--tone-ink)" : "hover:bg-muted"
          )}
        >
          <span
            className={cn(
              "flex size-9 shrink-0 items-center justify-center rounded-lg",
              current
                ? "bg-card text-(--tone-ink)"
                : tone
                  ? "bg-(--tone) text-(--tone-ink)"
                  : "bg-muted text-muted-foreground"
            )}
          >
            {icon}
          </span>
          {item.label}
        </Link>
      </li>
    )
  }

  return (
    <Sheet
      open={openOn === pathname}
      onOpenChange={(open) => setOpenOn(open ? pathname : null)}
    >
      <SheetTrigger
        aria-label="Open menu"
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-full outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/40",
          className
        )}
      >
        <Menu className="size-6" aria-hidden />
      </SheetTrigger>
      <SheetContent
        side="right"
        className="bg-background data-[side=right]:w-[min(20rem,86vw)]"
      >
        <div className="flex h-16 shrink-0 items-center border-b px-5">
          <SheetTitle className="text-lg font-extrabold tracking-tight">
            Menu
          </SheetTitle>
        </div>
        <nav
          aria-label="Store"
          className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain p-3"
        >
          {items.length > 0 && (
            <ul className="flex flex-col gap-1">
              {items.map((item) => {
                const tone = SECTION_OF[item.href]
                return row(
                  item,
                  tone ? (
                    <SectionIcon kind={tone} />
                  ) : (
                    <Newspaper className="size-5" aria-hidden />
                  ),
                  tone
                )
              })}
            </ul>
          )}
          <ul
            className={cn(
              "flex flex-col gap-1",
              items.length > 0 && "border-t pt-3"
            )}
          >
            {more.map(({ icon: Icon, ...item }) =>
              row(item, <Icon className="size-5" aria-hidden />)
            )}
          </ul>
        </nav>
        <div className="flex shrink-0 flex-col gap-2 border-t p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <Link
            href={signedIn ? "/learn" : "/login"}
            onClick={close}
            className={cn(buttonVariants({ size: "lg" }), "h-11 w-full")}
          >
            {signedIn ? <LayoutDashboard aria-hidden /> : <LogIn aria-hidden />}
            {signedIn ? "My dashboard" : "Sign in"}
          </Link>
          {signedIn && (
            <form action={logout}>
              <Button
                type="submit"
                variant="ghost"
                size="lg"
                className="w-full"
              >
                <LogOut aria-hidden />
                Sign out
              </Button>
            </form>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
