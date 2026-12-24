"use client"

import { Check, ShoppingCart } from "lucide-react"
import Link from "next/link"
import { useActionState } from "react"
import { addToCart, type CartState } from "@/app/cart/actions"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button, buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

const SIZE = "h-12 w-full text-base"

export function AddToCart({
  kind,
  slug,
  inCart,
}: {
  kind: string
  slug: string
  inCart: boolean
}) {
  const [state, action, pending] = useActionState<CartState, FormData>(
    addToCart,
    {}
  )

  if (inCart)
    return (
      <Link
        href="/cart"
        prefetch={false}
        className={cn(buttonVariants({ variant: "outline", size: "lg" }), SIZE)}
      >
        <Check aria-hidden />
        In your cart. View cart
      </Link>
    )

  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="slug" value={slug} />
      <Button
        type="submit"
        variant="outline"
        size="lg"
        className={SIZE}
        disabled={pending}
      >
        <ShoppingCart aria-hidden />
        {pending ? "Adding..." : "Add to cart"}
      </Button>
      {state.error && (
        <Alert variant="destructive">
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}
    </form>
  )
}
