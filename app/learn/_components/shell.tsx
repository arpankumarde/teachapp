"use client"

import {
  Bookmark,
  ClipboardCheck,
  LayoutDashboard,
  LogOut,
  NotebookText,
  Package,
  PlayCircle,
  Receipt,
  Store,
  Timer,
  UserRound,
  Video,
  type LucideIcon,
} from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { logout } from "@/app/actions"
import { BrandMark, CONTAINER, type Brand } from "@/components/site/shell"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar"
import type { Kind } from "@/lib/product"
import { cn } from "@/lib/utils"

type NavItem = {
  href: string
  label: string
  icon: LucideIcon
  // Other pages that belong to this entry.
  also?: string[]
}

const LEARNING: Record<Kind, NavItem> = {
  test: {
    href: "/learn/tests",
    label: "Test series",
    icon: ClipboardCheck,
    also: ["/learn/test/", "/learn/item/", "/learn/results/"],
  },
  live: { href: "/learn/live", label: "Live tests", icon: Timer },
  course: {
    href: "/learn/courses",
    label: "Courses",
    icon: PlayCircle,
    also: ["/learn/course/"],
  },
  notes: { href: "/learn/notes", label: "Study notes", icon: NotebookText },
  bundle: { href: "/learn/bundles", label: "Bundles", icon: Package },
}

const SAVED: NavItem = {
  href: "/learn/saved",
  label: "Saved questions",
  icon: Bookmark,
}

const CLASSES: NavItem = {
  href: "/learn/classes",
  label: "1:1 classes",
  icon: Video,
  also: ["/learn/classroom/"],
}

function NavGroup({ label, items }: { label?: string; items: NavItem[] }) {
  const pathname = usePathname()
  const { setOpenMobile } = useSidebar()
  if (!items.length) return null
  return (
    <SidebarGroup>
      {label && <SidebarGroupLabel>{label}</SidebarGroupLabel>}
      <SidebarMenu>
        {items.map(({ href, label, icon: Icon, also = [] }) => {
          const active =
            pathname === href ||
            (href !== "/learn" && pathname.startsWith(`${href}/`)) ||
            also.some((p) => pathname.startsWith(p))
          return (
            <SidebarMenuItem key={href}>
              <SidebarMenuButton
                isActive={active}
                tooltip={label}
                render={
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    onClick={() => setOpenMobile(false)}
                  />
                }
              >
                <Icon aria-hidden />
                <span>{label}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          )
        })}
      </SidebarMenu>
    </SidebarGroup>
  )
}

export function LearnShell({
  brand,
  userName,
  kinds,
  classes,
  defaultOpen,
  children,
}: {
  brand: Brand
  userName: string | null
  kinds: Kind[]
  classes: boolean
  defaultOpen: boolean
  children: React.ReactNode
}) {
  // A running test gets the whole screen, with no links to leave it by accident.
  if (usePathname().startsWith("/learn/attempt/"))
    return <main className={cn(CONTAINER, "py-6")}>{children}</main>

  const learning = (Object.keys(LEARNING) as Kind[])
    .filter((k) => kinds.includes(k))
    .map((k) => LEARNING[k])

  return (
    <SidebarProvider defaultOpen={defaultOpen}>
      <Sidebar collapsible="icon">
        <SidebarHeader className="h-16 justify-center border-b px-3 group-data-[collapsible=icon]:px-1.5">
          <BrandMark
            brand={brand}
            className="group-data-[collapsible=icon]:[&>span:last-child]:hidden"
          />
        </SidebarHeader>
        <SidebarContent>
          <NavGroup
            items={[
              { href: "/learn", label: "Dashboard", icon: LayoutDashboard },
              { href: "/", label: "Back to store", icon: Store },
            ]}
          />
          <NavGroup
            label="Learning"
            items={[
              ...learning,
              ...(kinds.includes("test") || kinds.includes("live")
                ? [SAVED]
                : []),
              ...(classes ? [CLASSES] : []),
            ]}
          />
          <NavGroup
            label="Account"
            items={[
              { href: "/learn/orders", label: "Orders", icon: Receipt },
              { href: "/learn/profile", label: "Profile", icon: UserRound },
            ]}
          />
        </SidebarContent>
        <SidebarFooter className="border-t">
          {userName && (
            <p className="truncate px-3 pt-1 text-sm font-semibold group-data-[collapsible=icon]:hidden">
              {userName}
            </p>
          )}
          <div className="flex items-center gap-1 group-data-[collapsible=icon]:flex-col">
            <form action={logout} className="min-w-0 flex-1">
              <SidebarMenuButton type="submit" tooltip="Sign out">
                <LogOut aria-hidden />
                <span>Sign out</span>
              </SidebarMenuButton>
            </form>
            <SidebarTrigger className="hidden md:inline-flex" />
          </div>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset className="min-w-0">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-background px-3 md:hidden">
          <SidebarTrigger />
          <BrandMark brand={brand} />
        </header>
        <div className={cn(CONTAINER, "py-6 sm:py-8")}>{children}</div>
      </SidebarInset>
    </SidebarProvider>
  )
}
