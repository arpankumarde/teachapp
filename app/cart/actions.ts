"use server"

import {
  MAX_CART,
  readCart,
  readCartRefs,
  refOf,
  sameRef,
  writeCart,
} from "@/lib/cart"
import {
  effectivePrice,
  getStoreItem,
  isCartKind,
  type Kind,
} from "@/lib/catalog"
import { readRefs } from "@/lib/checkout"

export type CartState = { error?: string }

export async function addToCart(
  _: CartState,
  form: FormData
): Promise<CartState> {
  const kind = String(form.get("kind")) as Kind
  const slug = String(form.get("slug"))
  if (!isCartKind(kind)) return { error: "This is bought on its own." }
  const { profile, item } = await getStoreItem(kind, slug)
  if (effectivePrice(item) === 0)
    return { error: "This is free. You do not need to add it to your cart." }

  const refs = (await readCart(profile)).map(refOf)
  const ref = { kind, id: item.id }
  if (refs.some(sameRef(ref))) return {}
  if (refs.length >= MAX_CART)
    return { error: `Your cart is full. It holds ${MAX_CART} items.` }
  await writeCart([...refs, ref])
  return {}
}

export async function removeFromCart(refs: string) {
  const gone = readRefs(String(refs))
  const kept = (await readCartRefs()).filter((r) => !gone.some(sameRef(r)))
  await writeCart(kept)
}
