import "server-only"
import { cookies } from "next/headers"
import {
  effectivePrice,
  isCartKind,
  itemsOf,
  type Item,
  type Kind,
  type Profile,
} from "./catalog"
import { readRefs, writeRefs, type Ref } from "./checkout"

// The store's own cart: item ids in a cookie on this store's host, so it works before
// sign-in and never touches the student's Testkart cart. Prices always come from the server.

const COOKIE = "ta_cart"

// Testkart's store checkout takes at most this many (MAX_STORE_ITEMS).
export const MAX_CART = 30

export type Line = { kind: Kind; item: Item }

export function findLines(profile: Profile, refs: Ref[]): Line[] {
  return refs.flatMap(({ kind, id }) => {
    const item = itemsOf(profile, kind).find((i) => i.id === id)
    return item && effectivePrice(item) > 0 ? [{ kind, item }] : []
  })
}

export async function readCartRefs() {
  const saved = (await cookies()).get(COOKIE)?.value ?? ""
  return readRefs(saved).filter((r) => isCartKind(r.kind))
}

// Items the teacher has since taken down, or made free, drop out here.
export async function readCart(profile: Profile) {
  return findLines(profile, await readCartRefs())
}

// Only in a server action or route handler.
export async function writeCart(refs: Ref[]) {
  const jar = await cookies()
  if (!refs.length) return void jar.delete(COOKIE)
  jar.set(COOKIE, writeRefs(refs), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 90,
  })
}

export const refOf = ({ kind, item }: Line): Ref => ({ kind, id: item.id })

export const sameRef = (a: Ref) => (b: Ref) =>
  a.kind === b.kind && a.id === b.id
