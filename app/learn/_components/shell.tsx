"use client"

import {
  Bookmark,
  ClipboardCheck,
  LayoutDashboard,
  LogOut,
  Menu,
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
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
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
  // For the tab bar on phones.
  short?: string
  icon: LucideIcon
  // Other pages that belong to this entry.
  also?: string[]
}

const LEARNING: Record<Kind, NavItem> = {
  test: {
    href: "/learn/tests",
    label: "Test series",
    short: "Tests",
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
  notes: {
    href: "/learn/notes",
    label: "Study notes",
    short: "Notes",
    icon: NotebookText,
  },
  bundle: { href: "/learn/bundles", label: "Bundles", icon: Package },
}

const SAVED: NavItem = {
  href: "/learn/saved",
  label: "Saved questions",
  short: "Saved",
  icon: Bookmark,
}

const HOME: NavItem = {
  href: "/learn",
  label: "Dashboard",
  short: "Home",
  icon: LayoutDashboard,
}

const PROFILE: NavItem = {
  href: "/learn/profile",
  label: "Profile",
  icon: UserRound,
}

const CLASSES: NavItem = {
  href: "/learn/classes",
  label: "1:1 classes",
  icon: Video,
  also: ["/learn/classroom/"],
}

// The two sections that get a tab on phones; the menu has them all.
const TAB_ORDER: Kind[] = ["test", "course", "notes", "live", "bundle"]

function isActive(pathname: string, { href, also = [] }: NavItem) {
  return (
    pathname === href ||
    (href !== "/learn" && pathname.startsWith(`${href}/`)) ||
    also.some((p) => pathname.startsWith(p))
  )
}

function NavGroup({ label, items }: { label?: string; items: NavItem[] }) {
  const pathname = usePathname()
  const { setOpenMobile } = useSidebar()
  if (!items.length) return null
  return (
    <SidebarGroup>
      {label && <SidebarGroupLabel>{label}</SidebarGroupLabel>}
      <SidebarMenu>
        {items.map((item) => {
          const { href, label, icon: Icon } = item
          const active = isActive(pathname, item)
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

function MenuButton() {
  const { toggleSidebar } = useSidebar()
  return (
    <Button
      variant="ghost"
      size="icon-lg"
      aria-label="Open menu"
      onClick={toggleSidebar}
    >
      <Menu className="size-5" aria-hidden />
    </Button>
  )
}

function TabBar({ items }: { items: NavItem[] }) {
  const pathname = usePathname()
  return (
    <nav
      aria-label="Main sections"
      className="fixed inset-x-0 bottom-0 z-30 flex h-16 border-t bg-background md:hidden"
    >
      {items.map((item) => {
        const active = isActive(pathname, item)
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 text-xs font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:ring-inset",
              active ? "text-primary" : "text-muted-foreground"
            )}
          >
            <span
              className={cn(
                "flex h-7 w-12 items-center justify-center rounded-full",
                active && "bg-accent"
              )}
            >
              <item.icon className="size-5" aria-hidden />
            </span>
            {item.short ?? item.label}
          </Link>
        )
      })}
    </nav>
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
  const saved = kinds.includes("test") || kinds.includes("live") ? [SAVED] : []
  const tabs = [
    HOME,
    ...TAB_ORDER.filter((k) => kinds.includes(k))
      .slice(0, 2)
      .map((k) => LEARNING[k]),
    ...saved,
    PROFILE,
  ]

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
            items={[HOME, { href: "/", label: "Back to store", icon: Store }]}
          />
          <NavGroup
            label="Learning"
            items={[...learning, ...saved, ...(classes ? [CLASSES] : [])]}
          />
          <NavGroup
            label="Account"
            items={[
              { href: "/learn/orders", label: "Orders", icon: Receipt },
              PROFILE,
            ]}
          />
        </SidebarContent>
        <SidebarFooter className="border-t">
          {userName && (
            <div className="flex items-center gap-2.5 px-2 pt-1 group-data-[collapsible=icon]:hidden">
              <Avatar aria-hidden>
                <AvatarFallback className="bg-accent font-semibold text-accent-foreground uppercase">
                  {userName.trim().slice(0, 1)}
                </AvatarFallback>
              </Avatar>
              <p className="truncate text-sm font-semibold">{userName}</p>
            </div>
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
      {/* Titles here are often long test names, so they are set smaller than elsewhere. */}
      <SidebarInset className="min-w-0 [--page-title:1.25rem] **:data-[slot=card-title]:text-base max-sm:**:data-[slot=card]:[--card-spacing:--spacing(4)] sm:[--page-title:1.5rem] sm:**:data-[slot=card-title]:text-lg lg:[--page-title:1.75rem]">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-1 border-b bg-background px-2 md:hidden">
          <MenuButton />
          <BrandMark brand={brand} />
        </header>
        <div className={cn(CONTAINER, "pt-5 pb-24 sm:pt-8 md:pb-8")}>
          {children}
        </div>
        <TabBar items={tabs} />
      </SidebarInset>
    </SidebarProvider>
  )
}
