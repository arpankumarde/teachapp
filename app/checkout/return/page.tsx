import type { Metadata } from "next"
import Link from "next/link"
import { notFound, redirect } from "next/navigation"
import { itemHref, type OrderDetails } from "@/app/learn/_lib/orders"
import { ForgetBought } from "@/components/checkout/remove-item"
import { CONTAINER } from "@/components/site/shell"
import { ReportPurchase } from "@/components/site/store-trackers"
import { TONES } from "@/components/site/tone"
import { Button, buttonVariants } from "@/components/ui/button"
import { api, ApiError } from "@/lib/api"
import { readCartRefs, sameRef } from "@/lib/cart"
import {
  checkoutPath,
  fromSegments,
  returnPath,
  returnQuery,
  signInPath,
  writeRefs,
  type PaidWith,
  type Ref,
} from "@/lib/checkout"
import { isAuthError } from "@/lib/error-text"
import { rupees } from "@/lib/product"
import { getToken } from "@/lib/session"
import { requireStore } from "@/lib/store"
import { cn } from "@/lib/utils"

export const metadata: Metadata = {
  title: "Payment",
  robots: { index: false, follow: false },
}

type Verified = { orderId: number | null; orderStatus: string | null }

type Outcome = "paid" | "failed" | "refunded" | "pending"

function outcomeOf(status: string | null | undefined): Outcome {
  if (status === "completed") return "paid"
  if (status === "refunded") return "refunded"
  if (status === "failed" || status === "cancelled") return "failed"
  return "pending"
}

function productId(i: OrderDetails["items"][number]) {
  const id = i.courseId ?? i.mockTestId ?? i.digitalProductId ?? i.bundleId
  return `${i.itemType}-${id ?? i.orderItemId}`
}

function boughtRefs(items: OrderDetails["items"]): Ref[] {
  return items.flatMap((i): Ref[] => {
    if (i.courseId) return [{ kind: "course", id: i.courseId }]
    if (i.mockTestId) return [{ kind: "test", id: i.mockTestId }]
    if (i.digitalProductId) return [{ kind: "notes", id: i.digitalProductId }]
    return []
  })
}

const COPY: Record<Outcome, { title: string; body: string }> = {
  paid: {
    title: "Your order is complete",
    body: "Your purchase is in your dashboard, ready to open.",
  },
  failed: {
    title: "The payment did not go through",
    body: "Nothing was added to your account. You can try again.",
  },
  refunded: {
    title: "This payment is being refunded",
    body: "It could not be used for this order, so the full amount goes back to you.",
  },
  pending: {
    title: "Your payment is not confirmed yet",
    body: "If you paid, this can take a few minutes. Check again before you pay a second time.",
  },
}

export default async function CheckoutReturnPage({
  searchParams,
}: PageProps<"/checkout/return">) {
  const store = await requireStore()
  const params = await searchParams
  const read = (key: string) => {
    const v = params[key]
    return typeof v === "string" ? v : ""
  }
  const from = fromSegments(
    read("from") === "cart"
      ? ["cart"]
      : [read("kind"), read("slug"), read("plan")]
  )
  if (!from) notFound()

  // PayU orders are named by transaction id, Cashfree ones by order id. An order the
  // offers covered in full ("free") had no payment to confirm.
  const number = (key: string) =>
    /^[1-9]\d{0,11}$/.test(read(key)) ? read(key) : ""
  const [txnid, order, free] = [read("txnid"), number("order"), number("free")]
  const paid: PaidWith | null = order
    ? { order }
    : free
      ? { free }
      : txnid
        ? { txnid }
        : null
  if (!paid) redirect(checkoutPath(from))

  const query = returnQuery(from, paid)
  const signIn = signInPath(returnPath(from, paid))
  const token = await getToken()
  if (!token) redirect(signIn)

  let verified: Verified | null = null
  let details: OrderDetails | null = null
  let signedOut = false
  try {
    verified = free
      ? { orderId: Number(free), orderStatus: null }
      : order
        ? await api<Verified>("payment/cashfree/verify", {
            method: "POST",
            token,
            body: { orderId: Number(order) },
          })
        : await api<Verified>("payment/payu/verify-and-complete", {
            method: "POST",
            token,
            body: { txnid },
          })
    if (verified.orderId)
      details = await api<OrderDetails>(
        `orders/details?id=${verified.orderId}`,
        { token }
      )
  } catch (e) {
    signedOut = e instanceof ApiError && isAuthError(e.status, e.message)
    console.error("[checkout return]", e instanceof Error ? e.message : e)
  }
  if (signedOut) redirect(signIn)

  // The gateway can call a payment failed before the order itself is closed.
  const settled = outcomeOf(details?.status)
  const outcome =
    settled === "pending" ? outcomeOf(verified?.orderStatus) : settled
  const copy = COPY[outcome]
  const single = details?.items.length === 1 ? details.items[0] : null
  const openHref =
    from !== "cart" && from.kind === "live"
      ? `/learn/live/${encodeURIComponent(from.slug)}`
      : ((single && itemHref(single)) ?? "/learn")
  const cart = outcome === "paid" && details ? await readCartRefs() : []
  const bought = boughtRefs(details?.items ?? []).filter((r) =>
    cart.some(sameRef(r))
  )
  const tone = TONES[from === "cart" ? "test" : from.kind]
  const primary = cn(buttonVariants({ size: "lg" }), "h-12 px-6 text-base")
  const secondary = cn(
    buttonVariants({ variant: "outline", size: "lg" }),
    "h-12 px-6 text-base"
  )

  return (
    <div data-flush className={cn("h-full bg-(--band)", tone.band)}>
      {bought.length > 0 && <ForgetBought items={writeRefs(bought)} />}
      {outcome === "paid" && details && store.tracking && (
        <ReportPurchase
          tracking={store.tracking}
          purchase={{
            orderId: details.id,
            value: Number(details.totalAmount),
            items: details.items.map((i) => ({
              id: productId(i),
              name: i.title,
              price: Number(i.priceAtPurchase),
            })),
          }}
        />
      )}
      <div className={cn(CONTAINER, "py-10 sm:py-16")}>
        <div className="max-w-2xl">
          <h1 className="text-[clamp(2rem,5vw,3.25rem)] leading-[1.05] font-bold tracking-[-0.02em] text-balance">
            {copy.title}
          </h1>
          <p className="mt-3 text-lg leading-normal text-pretty">
            {(outcome === "failed" && details?.paymentFailure?.message) ||
              copy.body}
          </p>

          {details && (
            <dl className="mt-8 divide-y divide-sheet-line rounded-lg border border-sheet-line bg-card px-4 text-base sm:px-5">
              {[
                [
                  details.items.length === 1 ? "Item" : "Items",
                  details.items.map((i) => i.title).join(", "),
                ],
                [
                  outcome === "paid" ? "Paid" : "Amount",
                  rupees(details.totalAmount),
                ],
                ["Order", `#${details.id}`],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between gap-6 py-3">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="min-w-0 text-end font-semibold break-words">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
          )}

          <div className="mt-8 flex flex-wrap gap-3">
            {outcome === "paid" && (
              <Link href={openHref} className={primary}>
                {single ? "Open it now" : "Go to my dashboard"}
              </Link>
            )}
            {outcome === "failed" && (
              <Link href={checkoutPath(from)} className={primary}>
                Try again
              </Link>
            )}
            {outcome === "pending" && (
              <form action="/checkout/return">
                {Object.entries(query).map(([k, v]) => (
                  <input key={k} type="hidden" name={k} value={v} />
                ))}
                <Button type="submit" size="lg" className="h-12 px-6 text-base">
                  Check again
                </Button>
              </form>
            )}
            {details ? (
              <Link href={`/learn/orders/${details.id}`} className={secondary}>
                View order
              </Link>
            ) : (
              <Link href="/learn/orders" className={secondary}>
                My orders
              </Link>
            )}
          </div>

          {outcome !== "paid" && (
            <p className="mt-6 text-base text-muted-foreground">
              Money taken but nothing here? Contact {store.name} with{" "}
              {details
                ? `order #${details.id}`
                : `reference ${txnid || order || free}`}
              .
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
