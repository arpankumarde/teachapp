import Link from "next/link"
import { logout } from "@/app/actions"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button, buttonVariants } from "@/components/ui/button"
import { PLATFORM_COMPANY } from "@/lib/legal"
import { cn } from "@/lib/utils"
import { NavLinks } from "./nav-links"

export const CONTAINER = "mx-auto w-full max-w-6xl px-4 sm:px-6"

export type Brand = {
  name: string
  avatarUrl: string | null
  tagline: string | null
}

export type NavItem = { href: string; label: string }

export function BrandMark({
  brand,
  className,
}: {
  brand: Brand
  className?: string
}) {
  return (
    <Link
      href="/"
      className={cn(
        "flex min-w-0 items-center gap-2.5 rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/40",
        className
      )}
    >
      <Avatar className="size-9">
        {brand.avatarUrl && <AvatarImage src={brand.avatarUrl} alt="" />}
        <AvatarFallback className="bg-primary font-display text-primary-foreground">
          {brand.name.slice(0, 1)}
        </AvatarFallback>
      </Avatar>
      <span className="truncate text-lg leading-none font-bold tracking-tight">
        {brand.name}
      </span>
    </Link>
  )
}

export function SiteHeader({
  brand,
  nav,
  signedIn,
}: {
  brand: Brand
  nav: NavItem[]
  signedIn: boolean
}) {
  return (
    <header className="sticky top-0 z-40 border-b bg-background">
      <div className={cn(CONTAINER, "flex h-16 items-center gap-6")}>
        <BrandMark brand={brand} className="me-auto lg:me-0" />
        <NavLinks
          items={nav}
          className="hidden flex-1 lg:flex"
          aria-label="Store"
        />
        <div className="flex shrink-0 items-center gap-1">
          {signedIn ? (
            <>
              <Link
                href="/learn"
                className={buttonVariants({ variant: "ghost", size: "sm" })}
              >
                My dashboard
              </Link>
              <form action={logout}>
                <Button type="submit" variant="outline" size="sm">
                  Sign out
                </Button>
              </form>
            </>
          ) : (
            <Link
              href="/login"
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              Sign in
            </Link>
          )}
        </div>
      </div>
      {nav.length > 0 && (
        <div className="border-t lg:hidden">
          <NavLinks
            items={nav}
            className={cn(CONTAINER, "overflow-x-auto py-1.5")}
            aria-label="Store"
          />
        </div>
      )}
    </header>
  )
}

function FooterColumn({ title, links }: { title: string; links: NavItem[] }) {
  if (!links.length) return null
  return (
    <nav aria-label={title} className="flex flex-col gap-2.5 text-sm">
      <h2 className="font-semibold text-foreground">{title}</h2>
      {links.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          className="w-fit rounded-sm text-foreground/80 outline-none hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/40"
        >
          {l.label}
        </Link>
      ))}
    </nav>
  )
}

export function SiteFooter({
  brand,
  browse,
  policies,
  signedIn,
}: {
  brand: Brand
  browse: NavItem[]
  policies: NavItem[]
  signedIn: boolean
}) {
  const account: NavItem[] = [
    { href: "/learn", label: "My dashboard" },
    { href: "/learn/orders", label: "Orders and receipts" },
    ...(signedIn ? [] : [{ href: "/login", label: "Sign in" }]),
    { href: "/about", label: "About and contact" },
  ]

  return (
    <footer className="border-t bg-tint">
      <div
        className={cn(
          CONTAINER,
          "grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,1fr))]"
        )}
      >
        <div className="flex max-w-sm flex-col gap-3">
          <BrandMark brand={brand} />
          {brand.tagline && (
            <p className="text-sm leading-relaxed text-foreground/75">
              {brand.tagline}
            </p>
          )}
        </div>
        <FooterColumn title="Browse" links={browse} />
        <FooterColumn title="Your account" links={account} />
        <FooterColumn title="Policies" links={policies} />
      </div>
      <div className="border-t">
        <div
          className={cn(
            CONTAINER,
            "flex flex-col gap-1 py-4 text-sm text-foreground/70 sm:flex-row sm:justify-between"
          )}
        >
          <p>Payments and invoices by {PLATFORM_COMPANY}.</p>
          <p>Powered by TeachApp</p>
        </div>
      </div>
    </footer>
  )
}
