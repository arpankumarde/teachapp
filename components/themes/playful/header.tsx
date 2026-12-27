import { Search, ShoppingBag } from "lucide-react"
import Link from "next/link"
import { logout } from "@/app/actions"
import {
  BrandMark,
  CONTAINER,
  type SiteHeaderProps,
} from "@/components/site/shell"
import { Button, buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { PlayfulNav } from "./nav"

const ROUND =
  "relative flex size-10 items-center justify-center rounded-full outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/40"

export function PlayfulHeader({
  brand,
  nav,
  signedIn,
  showCart,
  cartCount,
}: SiteHeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b bg-background">
      <div
        className={cn(
          CONTAINER,
          "flex h-[4.25rem] items-center gap-4 lg:gap-6"
        )}
      >
        <BrandMark
          brand={brand}
          className="[&>span:last-child]:font-heading [&>span:last-child]:font-extrabold [&>span:last-child]:tracking-tight"
        />
        <PlayfulNav items={nav} className="mx-auto hidden lg:flex" />
        <div className="flex shrink-0 items-center gap-1 max-lg:ms-auto">
          {showCart && (
            <>
              <Link
                href="/shop"
                aria-label="Search the store"
                className={cn(ROUND, "max-sm:hidden")}
              >
                <Search className="size-5" aria-hidden />
              </Link>
              <Link
                href="/cart"
                prefetch={false}
                aria-label={`Cart, ${cartCount} ${cartCount === 1 ? "item" : "items"}`}
                className={ROUND}
              >
                <ShoppingBag className="size-5" aria-hidden />
                {cartCount > 0 && (
                  <span
                    aria-hidden
                    className="absolute end-0 top-0 flex h-5 min-w-5 items-center justify-center rounded-full border border-paper-bundle-ink/40 bg-primary px-1 text-xs leading-none font-bold text-primary-foreground tabular-nums"
                  >
                    {cartCount}
                  </span>
                )}
              </Link>
            </>
          )}
          {signedIn ? (
            <>
              <form action={logout} className="max-md:hidden">
                <Button type="submit" variant="ghost" size="lg">
                  Sign out
                </Button>
              </form>
              <Link
                href="/learn"
                className={cn(buttonVariants({ size: "lg" }), "ms-1")}
              >
                My dashboard
              </Link>
            </>
          ) : (
            <Link
              href="/login"
              className={cn(buttonVariants({ size: "lg" }), "ms-1 px-5")}
            >
              Sign in
            </Link>
          )}
        </div>
      </div>
      {nav.length > 0 && (
        <div className={cn(CONTAINER, "pb-2.5 lg:hidden")}>
          <PlayfulNav items={nav} />
        </div>
      )}
    </header>
  )
}
