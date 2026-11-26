import Link from "next/link"
import { logout } from "@/app/actions"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button, buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export const CONTAINER = "mx-auto w-full max-w-6xl px-4 sm:px-6"

export type Brand = {
  name: string
  avatarUrl: string | null
  tagline: string | null
}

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
      <span className="truncate font-display text-xl leading-none font-semibold">
        {brand.name}
      </span>
    </Link>
  )
}

export function SiteHeader({
  brand,
  signedIn,
}: {
  brand: Brand
  signedIn: boolean
}) {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-backdrop-filter:bg-background/85">
      <div className={cn(CONTAINER, "flex h-16 items-center gap-3")}>
        <BrandMark brand={brand} className="me-auto" />
        <nav className="flex items-center gap-1 text-sm">
          {signedIn ? (
            <>
              <Link
                href="/library"
                className={buttonVariants({ variant: "ghost", size: "sm" })}
              >
                My library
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
        </nav>
      </div>
    </header>
  )
}

export function SiteFooter({
  brand,
  signedIn,
}: {
  brand: Brand
  signedIn: boolean
}) {
  return (
    <footer className="border-t bg-tint">
      <div
        className={cn(
          CONTAINER,
          "flex flex-col gap-8 py-10 md:flex-row md:items-start"
        )}
      >
        <div className="flex max-w-md flex-col gap-3 md:me-auto">
          <BrandMark brand={brand} />
          {brand.tagline && (
            <p className="text-sm text-muted-foreground">{brand.tagline}</p>
          )}
        </div>
        <nav className="flex flex-col gap-2 text-sm" aria-label="Footer">
          <Link href="/" className="hover:underline">
            All products
          </Link>
          <Link href="/library" className="hover:underline">
            My library
          </Link>
          <Link href="/learn/orders" className="hover:underline">
            Orders and receipts
          </Link>
          {!signedIn && (
            <Link href="/login" className="hover:underline">
              Sign in
            </Link>
          )}
        </nav>
      </div>
      <div className="border-t">
        <p className={cn(CONTAINER, "py-4 text-xs text-muted-foreground")}>
          Powered by TeachApp
        </p>
      </div>
    </footer>
  )
}
