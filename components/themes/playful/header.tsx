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
import { PlayfulMenu } from "./menu"
import { PlayfulNav } from "./nav"

const ROUND =
  "relative flex size-10 items-center justify-center rounded-full outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/40"

export function PlayfulHeader({
  brand,
  nav,
  info,
  signedIn,
  showCart,
  cartCount,
}: SiteHeaderProps) {
  return (
    <header className="relative border-b bg-background">
      <div
        className={cn(
          CONTAINER,
          "flex h-14 items-center gap-3 sm:h-[4.25rem] sm:gap-4 lg:gap-6"
        )}
      >
        <BrandMark
          brand={brand}
          className="max-sm:gap-2 max-sm:[&_[data-slot=avatar]]:size-8 [&>span:last-child]:font-heading [&>span:last-child]:font-extrabold [&>span:last-child]:tracking-tight max-sm:[&>span:last-child]:text-lg"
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
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "ms-1 max-sm:hidden"
                )}
              >
                My dashboard
              </Link>
            </>
          ) : (
            <Link
              href="/login"
              className={cn(
                buttonVariants({ size: "lg" }),
                "px-5 max-sm:h-9 max-sm:px-3 sm:ms-1"
              )}
            >
              Sign in
            </Link>
          )}
          <PlayfulMenu
            items={nav}
            info={info}
            signedIn={signedIn}
            showSearch={showCart}
            className="-me-2 lg:hidden"
          />
        </div>
      </div>
    </header>
  )
}
