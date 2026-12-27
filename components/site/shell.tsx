import { ShoppingCart } from "lucide-react"
import type { ComponentType } from "react"
import Link from "next/link"
import {
  FaFacebookF,
  FaInstagram,
  FaLinkedinIn,
  FaTelegram,
  FaXTwitter,
  FaYoutube,
} from "react-icons/fa6"
import { logout } from "@/app/actions"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button, buttonVariants } from "@/components/ui/button"
import type { SocialNetwork } from "@/lib/catalog"
import { poweredByUrl } from "@/lib/hosts"
import type { SocialLink } from "@/lib/social-links"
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
      <Avatar className="size-9 bg-background">
        {brand.avatarUrl && <AvatarImage src={brand.avatarUrl} alt="" />}
        <AvatarFallback className="bg-primary font-semibold text-primary-foreground">
          {brand.name.slice(0, 1)}
        </AvatarFallback>
      </Avatar>
      <span className="truncate text-xl leading-normal font-bold">
        {brand.name}
      </span>
    </Link>
  )
}

export function SiteHeader({
  brand,
  nav,
  signedIn,
  showCart,
  cartCount,
}: SiteHeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b bg-background">
      <div className={cn(CONTAINER, "flex h-16 items-center gap-6")}>
        <BrandMark brand={brand} />
        <NavLinks
          items={nav}
          className="hidden flex-1 self-stretch lg:flex"
          aria-label="Store"
        />
        <div className="ms-auto flex shrink-0 items-center gap-1">
          {showCart && (
            <Link
              href="/cart"
              prefetch={false}
              aria-label={`Cart, ${cartCount} ${cartCount === 1 ? "item" : "items"}`}
              className={cn(
                buttonVariants({ variant: "ghost", size: "icon-lg" }),
                "relative"
              )}
            >
              <ShoppingCart className="size-5" aria-hidden />
              {cartCount > 0 && (
                <span
                  aria-hidden
                  className="absolute end-0 top-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-xs leading-none font-bold text-primary-foreground tabular-nums"
                >
                  {cartCount}
                </span>
              )}
            </Link>
          )}
          {signedIn ? (
            <>
              <Link
                href="/learn"
                className={buttonVariants({ variant: "ghost", size: "sm" })}
              >
                My dashboard
              </Link>
              <form action={logout} className="max-sm:hidden">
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
            className={cn(
              CONTAINER,
              "h-11 [scrollbar-width:none] overflow-x-auto"
            )}
            aria-label="Store"
          />
        </div>
      )}
    </header>
  )
}

function FooterColumn({ title, links }: { title: string; links: NavItem[] }) {
  return (
    <nav aria-label={title} className="flex flex-col gap-2.5 text-[0.9375rem]">
      <h2 className="font-semibold">{title}</h2>
      {links.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          className="w-fit rounded-sm text-footer-muted outline-none hover:text-background hover:underline focus-visible:ring-3 focus-visible:ring-footer-muted"
        >
          {l.label}
        </Link>
      ))}
    </nav>
  )
}

export const SOCIAL_ICONS: Record<
  SocialNetwork,
  ComponentType<{ className?: string }>
> = {
  youtube: FaYoutube,
  instagram: FaInstagram,
  telegram: FaTelegram,
  facebook: FaFacebookF,
  twitter: FaXTwitter,
  linkedin: FaLinkedinIn,
}

function FooterSocials({ links }: { links: SocialLink[] }) {
  if (!links.length) return null
  return (
    <ul aria-label="Social links" className="mt-1 flex flex-wrap gap-2">
      {links.map(({ network, label, href }) => {
        const Icon = SOCIAL_ICONS[network]
        return (
          <li key={network}>
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={label}
              title={label}
              className="flex size-10 items-center justify-center rounded-lg border border-footer-line text-footer-muted outline-none hover:border-footer-muted hover:text-background focus-visible:ring-3 focus-visible:ring-footer-muted"
            >
              <Icon className="size-5" aria-hidden />
            </a>
          </li>
        )
      })}
    </ul>
  )
}

const STORE_LINKS: NavItem[] = [
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
]

export type SiteHeaderProps = {
  brand: Brand
  nav: NavItem[]
  signedIn: boolean
  showCart: boolean
  cartCount: number
}

export type SiteFooterProps = {
  brand: Brand
  browse: NavItem[]
  policies: NavItem[]
  socials: SocialLink[]
  host: string
  signedIn: boolean
}

// Three columns for every store with products, so the footer always fills its width.
export function footerColumns({
  browse,
  policies,
  signedIn,
}: Pick<SiteFooterProps, "browse" | "policies" | "signedIn">) {
  const account: NavItem[] = [
    { href: "/learn", label: "My dashboard" },
    { href: "/learn/orders", label: "Orders and receipts" },
    ...(signedIn ? [] : [{ href: "/login", label: "Sign in" }]),
  ]
  return [
    { title: "Browse", links: browse },
    { title: "Your account", links: account },
    { title: "Information", links: [...STORE_LINKS, ...policies] },
  ].filter((c) => c.links.length > 0)
}

export function currentYear() {
  return new Date().toLocaleDateString("en-GB", {
    year: "numeric",
    timeZone: "Asia/Kolkata",
  })
}

export function SiteFooter({
  brand,
  browse,
  policies,
  socials,
  host,
  signedIn,
}: SiteFooterProps) {
  const columns = footerColumns({ browse, policies, signedIn })
  const year = currentYear()

  return (
    <footer className="bg-foreground text-background">
      <div
        className={cn(
          CONTAINER,
          "grid grid-cols-2 gap-x-6 gap-y-9 py-10 sm:py-12",
          columns.length === 3
            ? "lg:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,1fr))]"
            : "lg:grid-cols-[minmax(0,2fr)_repeat(2,minmax(0,1fr))]"
        )}
      >
        <div className="col-span-2 flex max-w-sm flex-col gap-3 lg:col-span-1">
          <BrandMark
            brand={brand}
            className="[&_[data-slot=avatar]]:ring-2 [&_[data-slot=avatar]]:ring-background"
          />
          {brand.tagline && (
            <p className="text-[0.9375rem] leading-normal text-footer-muted">
              {brand.tagline}
            </p>
          )}
          <FooterSocials links={socials} />
        </div>
        {columns.map((c) => (
          <FooterColumn key={c.title} title={c.title} links={c.links} />
        ))}
      </div>
      <div className="border-t border-footer-line">
        <div
          className={cn(
            CONTAINER,
            "flex flex-col gap-1 py-4 text-sm text-footer-muted sm:flex-row sm:justify-between"
          )}
        >
          <p>
            &copy; {year} {brand.name}
          </p>
          <p>
            Powered by{" "}
            <a
              href={poweredByUrl(host)}
              target="_blank"
              rel="noopener"
              className="rounded-sm font-medium underline underline-offset-4 outline-none hover:text-background focus-visible:ring-3 focus-visible:ring-footer-muted"
            >
              TeachApp
            </a>
          </p>
        </div>
      </div>
    </footer>
  )
}
