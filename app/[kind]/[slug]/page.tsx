import {
  Check,
  ChevronLeft,
  Gift,
  Languages,
  Package,
  LockKeyhole,
  Star,
  Users,
  Zap,
} from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { BuyButton } from "@/components/buy-button"
import { JsonLd } from "@/components/site/json-ld"
import {
  Cover,
  FactList,
  imageOf,
  Price,
  ProductCard,
} from "@/components/site/product"
import { ReviewsSection } from "@/components/site/reviews"
import { SectionIcon } from "@/components/site/section-icon"
import { CONTAINER } from "@/components/site/shell"
import {
  descriptionOf,
  effectivePrice,
  factsOf,
  freeSampleOf,
  getStoreItem,
  itemsOf,
  KIND_NOUN,
  KINDS,
  learnersOf,
  listPrice,
  ratingOf,
  rupees,
  SECTIONS,
  type Kind,
} from "@/lib/catalog"
import { getItemDetails, type ContentRow } from "@/lib/details"
import { bundlesWith, similarItems, type BundleOffer } from "@/lib/related"
import { plainText, richText } from "@/lib/rich-text"
import { cn } from "@/lib/utils"

const FIRST_ROWS = 8

async function load(params: PageProps<"/[kind]/[slug]">["params"]) {
  const { kind, slug } = await params
  if (!KINDS.includes(kind as Kind)) notFound()
  const { profile, item } = await getStoreItem(
    kind as Kind,
    decodeURIComponent(slug)
  )
  return { kind: kind as Kind, profile, item }
}

export async function generateMetadata({
  params,
}: PageProps<"/[kind]/[slug]">): Promise<Metadata> {
  const { kind, item } = await load(params)
  const description =
    plainText(descriptionOf(item) ?? "").slice(0, 160) || undefined
  const image = imageOf(item)
  return {
    title: item.title,
    description,
    alternates: { canonical: `/${kind}/${encodeURIComponent(item.slug)}` },
    openGraph: {
      title: item.title,
      description,
      images: image ? [{ url: image }] : undefined,
    },
  }
}

const PROSE =
  "text-base leading-[1.7] text-foreground/85 [&_h1]:mt-6 [&_h1]:mb-2 [&_h1]:text-lg [&_h1]:font-semibold [&_h1]:text-foreground [&_h2]:mt-6 [&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-foreground [&_h3]:mt-5 [&_h3]:mb-2 [&_h3]:font-semibold [&_h3]:text-foreground [&_li]:mb-1 [&_ol]:mb-3 [&_ol]:list-decimal [&_ol]:ps-5 [&_p]:mb-3 [&_strong]:text-foreground [&_ul]:mb-3 [&_ul]:list-disc [&_ul]:ps-5 [&>:first-child]:mt-0 [&>:last-child]:mb-0"

function Heading({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <h2 id={id} className="text-xl font-bold tracking-tight">
      {children}
    </h2>
  )
}

export default async function ItemPage({
  params,
}: PageProps<"/[kind]/[slug]">) {
  const { kind, item, profile } = await load(params)
  const { store } = profile
  const [details, offers] = await Promise.all([
    getItemDetails(kind, item, store.teacherSlug),
    bundlesWith(profile, kind, item, store.teacherSlug),
  ])
  const best = offers[0]
  const section = SECTIONS.find((s) => s.kind === kind)!
  const price = effectivePrice(item)
  const saved = listPrice(item) - price
  const facts = factsOf(item).filter((f) => f.label !== "Language")
  const rating = ratingOf(item)
  const learners = learnersOf(item)
  const sample = freeSampleOf(item)
  const noun = KIND_NOUN[kind]
  const summary = descriptionOf(item)
  const about = details.about ?? summary
  const showSummary =
    summary && plainText(summary) !== plainText(about ?? "").trim()
  const languages = details.languages.length
    ? details.languages
    : item.language
      ? [item.language]
      : []
  const cta = price === 0 ? "Get it free" : "Buy now"

  // Bundle contents link through only when the item is also sold in this store.
  const linkable = (row: ContentRow) =>
    !!row.kind &&
    !!row.slug &&
    itemsOf(profile, row.kind).some((i) => i.slug === row.slug)

  const similar = similarItems(
    profile,
    kind,
    item,
    new Set(offers.map((o) => `bundle:${o.bundle.slug}`))
  )

  const purchase: { label: string; value: string }[] = [
    ...details.schedule,
    ...(languages.length
      ? [
          {
            label: languages.length > 1 ? "Languages" : "Language",
            value: languages.join(", "),
          },
        ]
      : []),
    ...(details.accessMonths
      ? [
          {
            label: "Access",
            value: `${details.accessMonths} ${details.accessMonths === 1 ? "month" : "months"}`,
          },
        ]
      : []),
  ]

  return (
    <div className={cn(CONTAINER, "pt-6 pb-28 sm:pt-8 lg:pb-4")}>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Product",
          name: item.title,
          description: plainText(about ?? "").slice(0, 500) || undefined,
          image: imageOf(item) ?? undefined,
          category: section.label,
          brand: { "@type": "Brand", name: store.name },
          offers: {
            "@type": "Offer",
            price: price.toFixed(2),
            priceCurrency: "INR",
            availability: "https://schema.org/InStock",
            url: `${store.origin}/${kind}/${encodeURIComponent(item.slug)}`,
          },
          ...(rating
            ? {
                aggregateRating: {
                  "@type": "AggregateRating",
                  ratingValue: rating.value,
                  reviewCount: rating.count,
                },
              }
            : {}),
        }}
      />
      <Link
        href={`/${section.path}`}
        className="inline-flex items-center gap-1 rounded-md text-sm font-medium text-foreground/75 outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/40"
      >
        <ChevronLeft className="size-4" aria-hidden />
        All {section.label.toLowerCase()}
      </Link>

      <div className="mt-5 grid gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1fr)_23rem]">
        <header className="flex flex-col gap-4">
          <p className="flex flex-wrap items-center gap-2 text-sm">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-tint px-2.5 py-1 font-semibold text-primary">
              <SectionIcon kind={kind} className="size-4" />
              {noun.charAt(0).toUpperCase() + noun.slice(1)}
            </span>
            {item.examName && (
              <span className="rounded-full border px-2.5 py-1 font-medium text-foreground/80">
                {item.examName}
              </span>
            )}
          </p>
          <h1 className="text-[clamp(1.5rem,3vw,2.125rem)] leading-tight font-bold tracking-tight text-balance">
            {item.title}
          </h1>
          {showSummary && (
            <p className="max-w-[68ch] text-[1.0625rem] leading-relaxed text-pretty text-foreground/80">
              {plainText(summary)}
            </p>
          )}
          <ul className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-foreground/80">
            {rating && (
              <li>
                <a
                  href="#reviews-section"
                  className="flex items-center gap-1.5 rounded-sm outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/40"
                >
                  <Star
                    className="size-4 fill-amber-500 text-amber-600"
                    aria-hidden
                  />
                  <span className="font-semibold text-foreground">
                    {rating.value}
                  </span>
                  <span className="text-muted-foreground">
                    ({rating.count} {rating.count === 1 ? "rating" : "ratings"})
                  </span>
                </a>
              </li>
            )}
            {learners >= 10 && (
              <li className="flex items-center gap-1.5">
                <Users className="size-4 text-primary" aria-hidden />
                {learners.toLocaleString("en-IN")} enrolled
              </li>
            )}
            {languages.length > 0 && (
              <li className="flex items-center gap-1.5">
                <Languages className="size-4 text-primary" aria-hidden />
                {languages.join(", ")}
              </li>
            )}
          </ul>
          {facts.length > 0 && (
            <FactList
              facts={facts}
              className="gap-x-2 gap-y-2 text-sm font-medium text-foreground/85 [&_svg]:size-4 [&_svg]:text-primary [&>li]:gap-1.5 [&>li]:rounded-lg [&>li]:border [&>li]:bg-card [&>li]:px-3 [&>li]:py-1.5"
            />
          )}
        </header>

        <aside
          id="buy"
          className="scroll-mt-24 lg:col-start-2 lg:row-span-2 lg:row-start-1"
        >
          <div className="overflow-hidden rounded-2xl border bg-card lg:sticky lg:top-24">
            <Cover item={item} kind={kind} className="border-b" />
            <div className="flex flex-col gap-4 p-5">
              <div className="flex flex-col gap-1">
                <Price item={item} size="lg" />
                {saved > 0 && (
                  <p className="text-sm font-medium text-saving-foreground">
                    You save {rupees(saved)}
                  </p>
                )}
              </div>
              {sample > 0 && (
                <p className="flex items-start gap-2 rounded-lg bg-tint px-3 py-2.5 text-sm text-foreground/85">
                  <Gift
                    className="mt-0.5 size-4 shrink-0 text-primary"
                    aria-hidden
                  />
                  <span>
                    <span className="font-semibold text-foreground">
                      {sample} {sample === 1 ? "test is" : "tests are"} free
                    </span>{" "}
                    to try before you buy.
                  </span>
                </p>
              )}
              {purchase.length > 0 && (
                <dl className="flex flex-col gap-2 text-sm">
                  {purchase.map((p) => (
                    <div key={p.label} className="flex justify-between gap-4">
                      <dt className="text-muted-foreground">{p.label}</dt>
                      <dd className="text-end font-medium">{p.value}</dd>
                    </div>
                  ))}
                </dl>
              )}
              <BuyButton kind={kind} slug={item.slug} label={cta} />
              {best && (
                <Link
                  href={`/bundle/${encodeURIComponent(best.bundle.slug)}`}
                  className="group flex flex-col gap-1 rounded-xl border border-primary/30 bg-tint p-3.5 outline-none hover:border-primary focus-visible:ring-3 focus-visible:ring-ring/40"
                >
                  <span className="flex items-center gap-1.5 text-sm font-semibold text-primary">
                    <Package className="size-4" aria-hidden />
                    {best.saving > 0
                      ? `Save ${best.saving}% with a bundle`
                      : "Also in a bundle"}
                  </span>
                  <span className="line-clamp-2 text-sm leading-snug font-medium group-hover:underline">
                    {best.bundle.title}
                  </span>
                  <span className="text-sm text-foreground/75">
                    {best.count} items for{" "}
                    <span className="font-semibold text-foreground">
                      {rupees(effectivePrice(best.bundle))}
                    </span>
                    {best.worth > effectivePrice(best.bundle) && (
                      <>
                        {" "}
                        <s>{rupees(best.worth)}</s>
                      </>
                    )}
                  </span>
                </Link>
              )}
              <ul className="flex flex-col gap-2.5 border-t pt-4 text-sm text-muted-foreground">
                <li className="flex gap-2.5">
                  <Zap
                    className="mt-0.5 size-4 shrink-0 text-primary"
                    aria-hidden
                  />
                  {price === 0
                    ? "Added to your dashboard straight away."
                    : "Opens in your dashboard as soon as payment goes through."}
                </li>
                {price > 0 && (
                  <li className="flex gap-2.5">
                    <LockKeyhole
                      className="mt-0.5 size-4 shrink-0 text-primary"
                      aria-hidden
                    />
                    Secure checkout.
                  </li>
                )}
              </ul>
            </div>
          </div>
        </aside>

        <div className="flex min-w-0 flex-col gap-10">
          {details.learn.length > 0 && (
            <section
              aria-labelledby="learn"
              className="rounded-2xl border bg-card p-5 sm:p-6"
            >
              <Heading id="learn">What you will learn</Heading>
              <ul className="mt-4 grid gap-x-8 gap-y-3 text-[0.9375rem] leading-snug md:grid-cols-2">
                {details.learn.map((point) => (
                  <li key={point} className="flex gap-2.5">
                    <Check
                      className="mt-0.5 size-4 shrink-0 text-primary"
                      aria-hidden
                    />
                    {point}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {offers.length > 0 && (
            <section aria-labelledby="bundles">
              <Heading id="bundles">Get it in a bundle and save</Heading>
              <p className="mt-1 text-sm text-foreground/75">
                This {noun} is part of{" "}
                {offers.length === 1 ? "a bundle" : `${offers.length} bundles`}{" "}
                from {store.name}.
              </p>
              <ul className="mt-4 flex flex-col gap-3">
                {offers.map((o) => (
                  <li key={o.bundle.id}>
                    <BundleOfferCard offer={o} />
                  </li>
                ))}
              </ul>
            </section>
          )}

          {details.contents && (
            <section aria-labelledby="contents">
              <Heading id="contents">{details.contents.heading}</Heading>
              <ContentList
                rows={details.contents.rows}
                numbered={kind === "test" || kind === "course"}
                linkable={linkable}
              />
            </section>
          )}

          {about && (
            <section aria-labelledby="about-item">
              <Heading id="about-item">
                {kind === "notes"
                  ? "About these study notes"
                  : `About this ${noun}`}
              </Heading>
              <div
                dangerouslySetInnerHTML={{ __html: richText(about) }}
                className={cn("mt-4 max-w-[70ch]", PROSE)}
              />
            </section>
          )}

          <ReviewsSection
            reviews={details.reviews}
            average={rating ? Number(rating.value) : null}
            count={rating?.count ?? 0}
            storeName={store.name}
          />

          {details.requirements.length > 0 && (
            <section aria-labelledby="requirements">
              <Heading id="requirements">Before you start</Heading>
              <ul className="mt-4 flex max-w-[70ch] list-disc flex-col gap-1.5 ps-5 text-[0.9375rem] text-foreground/85">
                {details.requirements.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </section>
          )}

          {details.disclaimer && (
            <section
              aria-labelledby="disclaimer"
              className="rounded-xl border px-4 py-3"
            >
              <h2 id="disclaimer" className="text-sm font-semibold">
                Note from {store.name}
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                {plainText(details.disclaimer)}
              </p>
            </section>
          )}
        </div>
      </div>

      {similar.length > 0 && (
        <section
          aria-labelledby="similar"
          className="mt-16 flex flex-col gap-4"
        >
          <h2
            id="similar"
            className="border-b pb-2.5 text-xl font-bold tracking-tight"
          >
            You may also like
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
            {similar.map((p) => (
              <ProductCard
                key={`${p.kind}-${p.item.id}`}
                item={p.item}
                kind={p.kind}
              />
            ))}
          </div>
        </section>
      )}

      <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-background px-4 py-3 lg:hidden">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
          <div className="min-w-0">
            <Price item={item} />
          </div>
          <a
            href="#buy"
            className="inline-flex h-11 shrink-0 items-center rounded-full bg-primary px-6 text-[0.9375rem] font-semibold text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/40"
          >
            {cta}
          </a>
        </div>
      </div>
    </div>
  )
}

function ContentList({
  rows,
  numbered,
  linkable,
}: {
  rows: ContentRow[]
  numbered: boolean
  linkable: (row: ContentRow) => boolean
}) {
  const first = rows.slice(0, FIRST_ROWS)
  const rest = rows.slice(FIRST_ROWS)
  const render = (row: ContentRow, i: number) => (
    <ContentItem
      key={`${i}-${row.title}`}
      row={row}
      n={numbered ? i + 1 : null}
      href={
        linkable(row) ? `/${row.kind}/${encodeURIComponent(row.slug!)}` : null
      }
    />
  )
  return (
    <div className="mt-4 overflow-hidden rounded-2xl border">
      <ol className="divide-y">{first.map(render)}</ol>
      {rest.length > 0 && (
        <details className="group border-t">
          <summary className="flex cursor-pointer list-none items-center justify-center gap-1 px-4 py-3 text-sm font-semibold text-primary outline-none group-open:hidden hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/40 [&::-webkit-details-marker]:hidden">
            Show all {rows.length}
          </summary>
          <ol className="divide-y" start={FIRST_ROWS + 1}>
            {rest.map((row, i) => render(row, i + FIRST_ROWS))}
          </ol>
        </details>
      )}
    </div>
  )
}

function ContentItem({
  row,
  n,
  href,
}: {
  row: ContentRow
  n: number | null
  href: string | null
}) {
  const body = (
    <>
      {n !== null ? (
        <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-tint text-xs font-semibold text-primary tabular-nums">
          {n}
        </span>
      ) : row.kind ? (
        <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-tint text-primary">
          <SectionIcon kind={row.kind} className="size-4" />
        </span>
      ) : null}
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span
          className={cn(
            "text-[0.9375rem] leading-snug font-medium",
            href && "group-hover:text-primary group-hover:underline"
          )}
        >
          {row.title}
        </span>
        {row.meta.length > 0 && (
          <span className="text-[0.8125rem] text-muted-foreground">
            {row.meta.join(", ")}
          </span>
        )}
      </span>
      {row.free && (
        <span className="mt-0.5 shrink-0 rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground">
          Free
        </span>
      )}
    </>
  )
  return (
    <li>
      {href ? (
        <Link
          href={href}
          className="group flex items-start gap-3 px-4 py-3 outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:ring-inset"
        >
          {body}
        </Link>
      ) : (
        <div className="flex items-start gap-3 px-4 py-3">{body}</div>
      )}
    </li>
  )
}

function BundleOfferCard({ offer }: { offer: BundleOffer }) {
  const { bundle, count, worth, saving } = offer
  const price = effectivePrice(bundle)
  return (
    <Link
      href={`/bundle/${encodeURIComponent(bundle.slug)}`}
      className="group flex gap-4 rounded-2xl border bg-card p-3 outline-none hover:border-primary/40 focus-visible:ring-3 focus-visible:ring-ring/40 sm:p-4"
    >
      <Cover
        item={bundle}
        kind="bundle"
        className="w-28 shrink-0 rounded-lg sm:w-44"
      />
      <span className="flex min-w-0 flex-1 flex-col gap-1.5">
        <span className="line-clamp-2 leading-snug font-semibold group-hover:text-primary">
          {bundle.title}
        </span>
        <span className="text-sm text-muted-foreground">
          {count} items in one purchase
        </span>
        <span className="mt-auto flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <span className="text-lg font-bold">{rupees(price)}</span>
          {worth > price && (
            <s className="text-sm text-muted-foreground">{rupees(worth)}</s>
          )}
          {saving > 0 && (
            <span className="rounded-md bg-saving px-1.5 py-0.5 text-xs font-semibold text-saving-foreground">
              {saving}% off
            </span>
          )}
        </span>
      </span>
    </Link>
  )
}
