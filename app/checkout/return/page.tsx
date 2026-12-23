import type { Metadata } from "next"
import Link from "next/link"
import { notFound, redirect } from "next/navigation"
import { itemHref, type OrderDetails } from "@/app/learn/_lib/orders"
import { CONTAINER } from "@/components/site/shell"
import { ReportPurchase } from "@/components/site/store-trackers"
import { TONES } from "@/components/site/tone"
import { Button, buttonVariants } from "@/components/ui/button"
import { api, ApiError } from "@/lib/api"
import { isAuthError } from "@/lib/error-text"
import { KINDS, rupees, type Kind } from "@/lib/product"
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

const COPY: Record<Outcome, { title: string; body: string }> = {
  paid: {
    title: "Payment received",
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
  const kind = read("kind") as Kind
  const slug = read("slug")
  const txnid = read("txnid")
  const order = Number(read("order"))
  const byOrder = Number.isInteger(order) && order > 0
  if (!KINDS.includes(kind) || !slug) notFound()

  const productHref = `/${kind}/${encodeURIComponent(slug)}`
  if (!txnid && !byOrder) redirect(productHref)

  const query = {
    kind,
    slug,
    ...(byOrder ? { order: String(order) } : { txnid }),
  }
  const signIn = `/login?next=${encodeURIComponent(
    `/checkout/return?${new URLSearchParams(query)}`
  )}`
  const token = await getToken()
  if (!token) redirect(signIn)

  let verified: Verified | null = null
  let details: OrderDetails | null = null
  let signedOut = false
  try {
    // PayU orders are named by transaction id, Cashfree ones by order id.
    verified = byOrder
      ? await api<Verified>("payment/cashfree/verify", {
          method: "POST",
          token,
          body: { orderId: order },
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
  const openHref =
    kind === "live"
      ? `/learn/live/${encodeURIComponent(slug)}`
      : ((details?.items[0] && itemHref(details.items[0])) ?? "/learn")
  const primary = cn(buttonVariants({ size: "lg" }), "h-12 px-6 text-base")
  const secondary = cn(
    buttonVariants({ variant: "outline", size: "lg" }),
    "h-12 px-6 text-base"
  )

  return (
    <div data-flush className={cn("h-full bg-(--band)", TONES[kind].band)}>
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
                ["Item", details.items.map((i) => i.title).join(", ")],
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
                Open it now
              </Link>
            )}
            {outcome === "failed" && (
              <Link href={productHref} className={primary}>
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
              {details ? `order #${details.id}` : `reference ${txnid || order}`}
              .
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
