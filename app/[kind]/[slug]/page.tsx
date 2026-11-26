import { ChevronLeft, LockKeyhole, Star, Zap } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { BuyButton } from "@/components/buy-button"
import { Cover, Price } from "@/components/site/product"
import { CONTAINER } from "@/components/site/shell"
import {
  descriptionOf,
  effectivePrice,
  factsOf,
  getTenantItem,
  KIND_NOUN,
  KINDS,
  listPrice,
  ratingOf,
  rupees,
  type Kind,
} from "@/lib/catalog"
import { plainText, richText } from "@/lib/rich-text"
import { cn } from "@/lib/utils"

async function load(params: PageProps<"/[kind]/[slug]">["params"]) {
  const { kind, slug } = await params
  if (!KINDS.includes(kind as Kind)) notFound()
  const { profile, item } = await getTenantItem(
    kind as Kind,
    decodeURIComponent(slug)
  )
  return { kind: kind as Kind, profile, item }
}

export async function generateMetadata({
  params,
}: PageProps<"/[kind]/[slug]">): Promise<Metadata> {
  const { item } = await load(params)
  return {
    title: item.title,
    description:
      plainText(descriptionOf(item) ?? "").slice(0, 160) || undefined,
  }
}

export default async function ItemPage({
  params,
}: PageProps<"/[kind]/[slug]">) {
  const { kind, item } = await load(params)
  const price = effectivePrice(item)
  const saved = listPrice(item) - price
  const facts = factsOf(item)
  const rating = ratingOf(item)
  const noun = KIND_NOUN[kind]
  const description = descriptionOf(item)

  return (
    <div className={cn(CONTAINER, "pt-6 pb-4 sm:pt-8")}>
      <Link
        href="/#catalogue"
        className="inline-flex items-center gap-1 rounded-md text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/40"
      >
        <ChevronLeft className="size-4" aria-hidden />
        All products
      </Link>

      <div className="mt-6 grid gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <header className="flex flex-col gap-4">
          <p className="text-sm font-medium text-primary">
            {item.examName
              ? `${item.examName} ${noun}`
              : noun.charAt(0).toUpperCase() + noun.slice(1)}
          </p>
          <h1 className="font-display text-[clamp(2rem,4.5vw,3rem)] leading-[1.08] font-semibold text-balance">
            {item.title}
          </h1>
          {rating && (
            <p className="flex items-center gap-1.5 text-sm">
              <Star
                className="size-4 fill-saving-foreground text-saving-foreground"
                aria-hidden
              />
              <span className="font-semibold">{rating.value}</span>
              <span className="text-muted-foreground">
                from {rating.count} {rating.count === 1 ? "review" : "reviews"}
              </span>
            </p>
          )}
        </header>

        <aside className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <div className="overflow-hidden rounded-2xl border bg-card lg:sticky lg:top-24">
            <Cover item={item} kind={kind} className="border-b" />
            <div className="flex flex-col gap-4 p-5">
              <Price item={item} size="lg" />
              {saved > 0 && (
                <p className="-mt-2 text-sm font-medium text-saving-foreground">
                  You save {rupees(saved)}
                </p>
              )}
              {item.startTime && (
                <p className="text-sm">
                  Starts{" "}
                  <span className="font-semibold">
                    {new Date(item.startTime).toLocaleString("en-IN", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </span>
                </p>
              )}
              <BuyButton
                kind={kind}
                slug={item.slug}
                label={price === 0 ? "Get it free" : "Buy now"}
              />
              <ul className="flex flex-col gap-2.5 border-t pt-4 text-sm text-muted-foreground">
                <li className="flex gap-2.5">
                  <Zap
                    className="mt-0.5 size-4 shrink-0 text-primary"
                    aria-hidden
                  />
                  {price === 0
                    ? "Added to your library straight away."
                    : "Opens in your library as soon as payment goes through."}
                </li>
                {price > 0 && (
                  <li className="flex gap-2.5">
                    <LockKeyhole
                      className="mt-0.5 size-4 shrink-0 text-primary"
                      aria-hidden
                    />
                    Secure checkout with PayU.
                  </li>
                )}
              </ul>
            </div>
          </div>
        </aside>

        <div className="flex flex-col gap-12">
          {facts.length > 0 && (
            <section aria-labelledby="includes">
              <h2 id="includes" className="text-lg font-semibold">
                What you get
              </h2>
              <dl className="mt-4 grid grid-cols-2 overflow-hidden rounded-2xl border sm:grid-cols-3">
                {facts.map((f) => (
                  <div
                    key={f.label}
                    className="-mt-px -ml-px flex flex-col gap-1 border-t border-l p-4"
                  >
                    <dt className="text-sm text-muted-foreground">{f.label}</dt>
                    <dd className="font-semibold">{f.value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          {description && (
            <section aria-labelledby="about-item">
              <h2 id="about-item" className="text-lg font-semibold">
                About this {noun}
              </h2>
              <div
                dangerouslySetInnerHTML={{ __html: richText(description) }}
                className="mt-4 max-w-[68ch] text-base leading-[1.7] text-foreground/85 [&_h1]:mt-6 [&_h1]:mb-2 [&_h1]:text-lg [&_h1]:font-semibold [&_h1]:text-foreground [&_h2]:mt-6 [&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-foreground [&_h3]:mt-5 [&_h3]:mb-2 [&_h3]:font-semibold [&_h3]:text-foreground [&_li]:mb-1 [&_ol]:mb-3 [&_ol]:list-decimal [&_ol]:ps-5 [&_p]:mb-3 [&_ul]:mb-3 [&_ul]:list-disc [&_ul]:ps-5 [&>:first-child]:mt-0"
              />
            </section>
          )}
        </div>
      </div>
    </div>
  )
}
