import type { Metadata } from "next"
import { Checkout, readCode } from "@/components/checkout/checkout"
import { EmptyCart } from "@/components/site/empty-cart"
import { readCart } from "@/lib/cart"
import { getStoreProfile, shelvesOf } from "@/lib/catalog"
import { getUser } from "@/lib/session"

export const metadata: Metadata = {
  title: "Your cart",
  robots: { index: false, follow: false },
}

export default async function CartPage({ searchParams }: PageProps<"/cart">) {
  const profile = await getStoreProfile()
  const lines = await readCart(profile)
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
    <EmptyCart shelves={shelvesOf(profile)} signedIn={!!(await getUser())} />
  )
}
