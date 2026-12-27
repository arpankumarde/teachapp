import { ArrowRight } from "lucide-react"
import Link from "next/link"
import { CheckoutHeading } from "@/components/checkout/checkout"
import { buttonVariants } from "@/components/ui/button"
import { effectivePrice, learnersOf, type Shelf } from "@/lib/product"
import { cn } from "@/lib/utils"
import { ProductCard } from "./product-card"
import { CONTAINER } from "./shell"

const SUGGESTIONS = 4

// Free items open without paying, so only paid ones are worth suggesting for a cart.
function popularOf(shelves: Shelf[]) {
  return shelves
    .flatMap(({ kind, items }) => items.map((item) => ({ kind, item })))
    .filter(({ item }) => effectivePrice(item) > 0)
    .sort((a, b) => learnersOf(b.item) - learnersOf(a.item))
    .slice(0, SUGGESTIONS)
}

export function EmptyCart({
  shelves,
  signedIn,
}: {
  shelves: Shelf[]
  signedIn: boolean
}) {
  const popular = popularOf(shelves)
  // /shop is a 404 while the store has nothing in it.
  const shop = shelves.length ? "/shop" : "/"

  return (
    <div
      className={cn(CONTAINER, "flex flex-col gap-8 pt-3 sm:gap-10 sm:pt-6")}
    >
      <section className="flex flex-col items-center gap-x-12 gap-y-5 rounded-2xl border bg-tint px-5 py-6 text-center sm:flex-row sm:px-12 sm:py-8 sm:text-start">
        <CartArt className="w-32 shrink-0 sm:w-44" />
        <div className="flex min-w-0 flex-col items-center sm:items-start">
          <CheckoutHeading>Your cart is empty</CheckoutHeading>
          <p className="mt-2 max-w-md text-[0.9375rem] leading-relaxed text-pretty sm:text-lg">
            {signedIn
              ? "Add test series, courses and study notes, then pay for them together."
              : "Sign in to browse the store, add what you need and pay for it all together."}
          </p>
          <Link
            href={signedIn ? shop : `/login?next=${encodeURIComponent(shop)}`}
            className={cn(
              buttonVariants({ size: "lg" }),
              "mt-5 h-12 gap-2 px-6 text-base"
            )}
          >
            Browse the store
            <ArrowRight aria-hidden />
          </Link>
        </div>
      </section>

      {popular.length > 0 && (
        <section aria-labelledby="popular" className="flex flex-col gap-4">
          <h2
            id="popular"
            className="text-[1.375rem] font-bold tracking-[-0.01em] sm:text-[1.75rem]"
          >
            Popular in the store
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            {popular.map(({ kind, item }, n) => (
              <ProductCard
                key={`${kind}-${item.id}`}
                item={item}
                kind={kind}
                n={n}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

// Drawn in the store's own colours, so it suits every theme.
function CartArt({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 160 124"
      aria-hidden
      className={className}
      fill="none"
      stroke="var(--foreground)"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <ellipse
        cx="84"
        cy="64"
        rx="72"
        ry="54"
        fill="var(--accent)"
        stroke="none"
      />
      <path
        d="M66 46V20a4 4 0 0 1 4-4h24a4 4 0 0 1 4 4v26"
        fill="var(--background)"
        strokeDasharray="5 6"
      />
      <path d="M75 27h14M75 35h9" />
      <path d="M44 46h84l-10 38H54z" fill="var(--paper-test)" />
      <path d="M72 46l4 38M100 46l-4 38M49 65h74" strokeWidth="2.25" />
      <path d="M20 30h15a4 4 0 0 1 4 3l17 62h62" />
      <circle cx="64" cy="106" r="7" fill="var(--primary-fill)" />
      <circle cx="110" cy="106" r="7" fill="var(--primary-fill)" />
      <path d="M124 22v10M119 27h10M36 72v8M32 76h8" strokeWidth="2.25" />
    </svg>
  )
}
