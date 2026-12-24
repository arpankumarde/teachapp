import type { Metadata } from "next"
import Link from "next/link"
import {
  Checkout,
  CheckoutHeading,
  readCode,
} from "@/components/checkout/checkout"
import { CONTAINER } from "@/components/site/shell"
import { buttonVariants } from "@/components/ui/button"
import { readCart } from "@/lib/cart"
import { getStoreProfile } from "@/lib/catalog"
import { cn } from "@/lib/utils"

export const metadata: Metadata = {
  title: "Your cart",
  robots: { index: false, follow: false },
}

export default async function CartPage({ searchParams }: PageProps<"/cart">) {
  const lines = await readCart(await getStoreProfile())
  if (lines.length)
    return (
      <Checkout
        from="cart"
        title="Your cart"
        lines={lines}
        code={readCode((await searchParams).code)}
      />
    )

  return (
    <div className={cn(CONTAINER, "py-10 sm:py-16")}>
      <CheckoutHeading>Your cart is empty</CheckoutHeading>
      <p className="mt-3 max-w-md text-lg leading-normal text-pretty">
        Add test series, courses and study notes, then pay for them together.
      </p>
      <Link
        href="/"
        className={cn(
          buttonVariants({ size: "lg" }),
          "mt-6 h-12 px-6 text-base"
        )}
      >
        Browse the store
      </Link>
    </div>
  )
}
