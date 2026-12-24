"use client"

import { useEffect, useTransition } from "react"
import { removeFromCart } from "@/app/cart/actions"
import { Button } from "@/components/ui/button"

export function RemoveItem({ item, title }: { item: string; title: string }) {
  const [pending, start] = useTransition()
  return (
    <Button
      type="button"
      variant="link"
      size="sm"
      className="h-auto px-0 text-[0.9375rem]"
      disabled={pending}
      aria-label={`Remove ${title} from your cart`}
      onClick={() => start(() => removeFromCart(item))}
    >
      {pending ? "Removing..." : "Remove"}
    </Button>
  )
}

// A page cannot change cookies while it renders, so a paid order clears its items from here.
export function ForgetBought({ items }: { items: string }) {
  useEffect(() => {
    void removeFromCart(items)
  }, [items])
  return null
}
