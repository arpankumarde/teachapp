import Link from "next/link"
import { Cover, imageOf } from "@/components/site/product"
import { SectionIcon } from "@/components/site/section-icon"
import { CONTAINER } from "@/components/site/shell"
import { TONES } from "@/components/site/tone"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { buttonVariants } from "@/components/ui/button"
import { getPlans } from "@/lib/access"
import { api, ApiError } from "@/lib/api"
import { getCaller } from "@/lib/caller"
import { orderItemOf, refOf, sameRef, type Line } from "@/lib/cart"
import {
  checkoutPath,
  writeRefs,
  type CheckoutFrom,
  type Quote,
} from "@/lib/checkout"
import { isAuthError } from "@/lib/error-text"
import { findPlan, lengthLabel, PLAN_GONE, planPrice } from "@/lib/plans"
import { effectivePrice, KIND_NOUN, learnHref, rupees } from "@/lib/product"
import { getToken } from "@/lib/session"
import { requireStore } from "@/lib/store"
import { cn } from "@/lib/utils"
import { PayButton } from "./pay-button"
import { PromoCode } from "./promo-code"
import { RemoveItem } from "./remove-item"

const BIG = "h-12 w-full text-base"

export function readCode(raw: string | string[] | undefined) {
  const code = typeof raw === "string" ? raw.trim().toUpperCase() : ""
  return code && code.length <= 50 ? code : null
}

// Without a token this is the price for a visitor. What depends on the account, such as
// items already owned or a code already used, is checked again when they pay.
async function getQuote(
  lines: Line[],
  code: string | null,
  token: string | null
) {
  const quote = await api<Quote>("store/quote", {
    method: "POST",
    token,
    caller: await getCaller(),
    body: { items: lines.map(orderItemOf), code: code ?? undefined },
  })
  // Never show or charge the main plan's price for another plan.
  const wrong = lines.find((l) => {
    const priced = quote.items.find(sameRef(refOf(l)))
    return (priced?.planId ?? null) !== (l.plan ?? null)
  })
  if (wrong) throw new Error(`Priced ${wrong.item.slug} on another plan`)
  return quote
}

async function priceOrder(lines: Line[], code: string | null) {
  const token = await getToken()
  if (token) {
    try {
      const quote = await getQuote(lines, code, token)
      return { quote, signedIn: true, refusal: null }
    } catch (e) {
      // An ended session shops on as a visitor.
      if (!(e instanceof ApiError && isAuthError(e.status, e.message))) {
        console.error("[checkout]", e instanceof Error ? e.message : e)
        const refusal =
          e instanceof ApiError && e.status < 500
            ? e.message
            : "We could not get the final price. Please try again."
        return { quote: null, signedIn: true, refusal }
      }
    }
  }
  // Without a quote the page shows the plain prices until the visitor signs in.
  const quote = await getQuote(lines, code, null).catch((e) => {
    console.error("[checkout] visitor", e instanceof Error ? e.message : e)
    return null
  })
  return { quote, signedIn: false, refusal: null }
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="min-w-0 break-words">{label}</dt>
      <dd className="shrink-0 font-semibold tabular-nums">{value}</dd>
    </div>
  )
}

export function CheckoutHeading({ children }: { children: React.ReactNode }) {
  return (
    <h1 className="text-[clamp(1.75rem,3.8vw,2.75rem)] leading-[1.08] font-bold tracking-[-0.02em] text-balance">
      {children}
    </h1>
  )
}

export async function Checkout({
  from,
  title,
  lines,
  code,
}: {
  from: CheckoutFrom
  title: string
  lines: Line[]
  code: string | null
}) {
  const { quote, signedIn, refusal } = await priceOrder(lines, code)
  const { teacherSlug } = await requireStore()
  const rows = await Promise.all(
    lines.map(async (line) => {
      const priced = quote?.items.find(sameRef(refOf(line)))
      const plans = await getPlans(line.kind, line.item.id, teacherSlug)
      const plan = findPlan(plans, line.plan)
      return {
        ...line,
        ref: refOf(line),
        months: plan?.months ?? null,
        price:
          priced?.price ?? (plan ? planPrice(plan) : effectivePrice(line.item)),
        problem:
          priced?.problem ?? (!priced && line.plan && !plan ? PLAN_GONE : null),
      }
    })
  )
  const buying = rows.filter((r) => !r.problem)
  const subtotal =
    quote?.subtotal ?? buying.reduce((sum, r) => sum + r.price, 0)

  return (
    <div className={cn(CONTAINER, "py-8 sm:py-12")}>
      <CheckoutHeading>{title}</CheckoutHeading>
      <div className="mt-6 grid items-start gap-x-10 gap-y-6 sm:mt-8 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <ul className="divide-y rounded-2xl bg-card px-4 shadow-card sm:px-6">
          {rows.map(({ kind, item, ref, months, price, problem }) => (
            <li key={`${kind}-${item.id}`} className="flex gap-4 py-4 sm:py-5">
              <div className="w-24 shrink-0 sm:w-36" aria-hidden>
                {imageOf(item) ? (
                  <Cover item={item} kind={kind} className="rounded-lg" />
                ) : (
                  <div
                    className={cn(
                      "flex aspect-video items-center justify-center rounded-lg [&_svg]:size-7",
                      TONES[kind].paper,
                      TONES[kind].ink
                    )}
                  >
                    <SectionIcon kind={kind} />
                  </div>
                )}
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <p
                  className={cn(
                    "text-[0.8125rem] font-semibold first-letter:uppercase",
                    TONES[kind].ink
                  )}
                >
                  {KIND_NOUN[kind]}
                </p>
                <div className="flex flex-wrap justify-between gap-x-4 gap-y-1">
                  <Link
                    href={`/${kind}/${encodeURIComponent(item.slug)}`}
                    className="min-w-0 grow basis-48 rounded-sm text-base leading-snug font-semibold outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/40 sm:text-lg"
                  >
                    {item.title}
                  </Link>
                  {!problem && (
                    <span className="text-lg font-bold tabular-nums">
                      {rupees(price)}
                    </span>
                  )}
                </div>
                {!problem && months !== null && (
                  <p className="text-[0.9375rem] text-muted-foreground">
                    Access for {lengthLabel(months)}
                  </p>
                )}
                {problem && (
                  <p className="text-[0.9375rem] font-medium text-destructive">
                    {problem}
                  </p>
                )}
                <div className="mt-auto flex gap-4 pt-1">
                  {problem?.startsWith("You already have") && (
                    <Link
                      href={learnHref(kind, item)}
                      className={cn(
                        buttonVariants({ variant: "link", size: "sm" }),
                        "h-auto px-0 text-[0.9375rem]"
                      )}
                    >
                      Open it
                    </Link>
                  )}
                  {from === "cart" && (
                    <RemoveItem item={writeRefs([ref])} title={item.title} />
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>

        <section
          aria-labelledby="summary"
          className="flex flex-col gap-5 rounded-2xl bg-card p-5 shadow-card sm:p-6 lg:sticky lg:top-[calc(5rem+var(--headline))]"
        >
          <h2 id="summary" className="text-xl leading-tight font-bold">
            Order summary
          </h2>

          {quote && buying.length > 0 && (
            <PromoCode
              key={code ?? ""}
              from={from}
              asked={code}
              applied={quote.code}
              message={quote.codeError}
              fine={quote.codeNotNeeded}
              offers={quote.publicCodes}
            />
          )}

          {buying.length > 0 && (
            <dl className="flex flex-col gap-2.5 text-base">
              <Row
                label={
                  buying.length === 1
                    ? "Price"
                    : `Price of ${buying.length} items`
                }
                value={rupees(subtotal)}
              />
              {quote?.offers.map((o) => (
                <Row
                  key={o.code}
                  label={`Offer ${o.code}`}
                  value={`-${rupees(o.amount)}`}
                />
              ))}
              {quote?.code && (
                <Row
                  label={`Code ${quote.code.code}`}
                  value={`-${rupees(quote.code.amount)}`}
                />
              )}
              <div className="mt-1 flex items-baseline justify-between gap-4 border-t pt-3.5">
                <dt className="text-lg font-bold">Total</dt>
                <dd className="text-2xl font-bold tabular-nums">
                  {rupees(quote?.total ?? subtotal)}
                </dd>
              </div>
            </dl>
          )}

          {!quote && !signedIn && buying.length > 0 && (
            <p className="text-[0.9375rem] text-muted-foreground">
              {code
                ? `We check your code ${code} after you sign in.`
                : "You can add a promo code after you sign in."}
            </p>
          )}

          {refusal ? (
            <div className="flex flex-col gap-3">
              <Alert variant="destructive">
                <AlertDescription>{refusal}</AlertDescription>
              </Alert>
              <a
                href={checkoutPath(from, code)}
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  BIG
                )}
              >
                Try again
              </a>
            </div>
          ) : buying.length > 0 ? (
            <PayButton
              from={from}
              items={writeRefs(buying.map((r) => r.ref))}
              code={quote?.code?.code ?? null}
              total={quote?.total ?? null}
              signedIn={signedIn}
            />
          ) : (
            <p className="text-base text-muted-foreground">
              There is nothing here to pay for.
            </p>
          )}
        </section>
      </div>
    </div>
  )
}
