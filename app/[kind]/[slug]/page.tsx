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
import { AddToCart } from "@/components/add-to-cart"
import { ClaimButton } from "@/components/claim-button"
import { JsonLd } from "@/components/site/json-ld"
import { FreeTexts } from "@/components/site/free-texts"
import { NotesFiles } from "@/components/site/notes-files"
import { PlanPicker } from "@/components/site/plan-picker"
import { PostPage, postMetadata } from "@/components/site/post-page"
import { Cover, FactTable, imageOf, Price } from "@/components/site/product"
import { ProductCard } from "@/components/site/product-card"
import { TABLES } from "@/components/site/prose"
import { ReviewsSection } from "@/components/site/reviews"
import { buttonVariants } from "@/components/ui/button"
import { SectionBadge, SectionIcon } from "@/components/site/section-icon"
import { ShareButton } from "@/components/site/share-button"
import { CONTAINER } from "@/components/site/shell"
import { TONES } from "@/components/site/tone"
import { FolderList } from "@/components/site/folder-list"
import { getPlansAndAccess } from "@/lib/access"
import { folderTree, type Folder } from "@/lib/folders"
import { readCartRefs, sameRef } from "@/lib/cart"
import {
  descriptionOf,
  effectivePrice,
  factsOf,
  freeSampleOf,
  getStoreItem,
  isCartKind,
  itemsOf,
  KIND_NOUN,
  KINDS,
  learnersOf,
  learnHref,
  listPrice,
  ratingOf,
  rupees,
  SECTIONS,
  type Kind,
} from "@/lib/catalog"
import { checkoutPath } from "@/lib/checkout"
import { getItemDetails, type ContentRow } from "@/lib/details"
import {
  accessDate,
  findPlan,
  lengthLabel,
  mainPlan,
  planPrice,
  readPlanId,
} from "@/lib/plans"
import { findPostType } from "@/lib/post-types"
import { bundlesWith, similarItems, type BundleOffer } from "@/lib/related"
import { isReviewKind } from "@/lib/review-input"
import { plainText, richText } from "@/lib/rich-text"
import { getToken } from "@/lib/session"
import { requireStore } from "@/lib/store"
import { cn } from "@/lib/utils"

const FIRST_ROWS = 8

type Params = PageProps<"/[kind]/[slug]">["params"]

// The segment holds the kind of a product, such as /test/<slug>, or the type of a post, such as
// /blog/<slug>.
async function postRef(params: Params) {
  const { kind, slug } = await params
  if (KINDS.includes(kind as Kind)) return null
  const type = findPostType(kind, (await requireStore()).postTypes)
  return type && { type, slug }
}

async function load(params: Params) {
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
  const post = await postRef(params)
  if (post) return postMetadata(post)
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
  "text-[0.9375rem] leading-relaxed sm:text-[1.0625rem] [&_h1]:mt-6 [&_h1]:mb-2 [&_h1]:text-lg [&_h1]:font-semibold [&_h1]:text-foreground [&_h2]:mt-6 [&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-foreground [&_h3]:mt-5 [&_h3]:mb-2 [&_h3]:font-semibold [&_h3]:text-foreground [&_li]:mb-1 [&_ol]:mb-3 [&_ol]:list-decimal [&_ol]:ps-5 [&_p]:mb-3 [&_strong]:text-foreground [&_ul]:mb-3 [&_ul]:list-disc [&_ul]:ps-5 [&>:first-child]:mt-0 [&>:last-child]:mb-0"

function Heading({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <h2 id={id} className="text-xl font-bold tracking-[-0.01em] sm:text-2xl">
      {children}
    </h2>
  )
}

export default async function ItemPage({
  params,
  searchParams,
}: PageProps<"/[kind]/[slug]">) {
  const post = await postRef(params)
  if (post) return <PostPage {...post} />

  const { kind, item, profile } = await load(params)
  const { store } = profile
  const token = await getToken()
  const [details, offers, cart, { plans, access }, query] = await Promise.all([
    getItemDetails(kind, item, store.teacherSlug),
    bundlesWith(profile, kind, item, store.teacherSlug),
    readCartRefs(),
    getPlansAndAccess(kind, item.id, store.teacherSlug, token),
    searchParams,
  ])
  const plan =
    findPlan(plans, readPlanId(query.plan)) ?? mainPlan(plans) ?? null
  const planId = plan?.id ?? null
  // The item at the picked plan's price. The main plan is the item's own price.
  const offer =
    plan && plan.id !== null
      ? {
          ...item,
          price: plan.price,
          discountPrice: planPrice(plan),
          originalPrice: null,
        }
      : item
  const best = offers[0]
  const section = SECTIONS.find((s) => s.kind === kind)!
  const price = effectivePrice(offer)
  const saved = listPrice(offer) - price
  const facts = factsOf(item).filter((f) => f.label !== "Language")
  const rating = ratingOf(item)
  const learners = learnersOf(item)
  const sample = freeSampleOf(item)
  const noun = KIND_NOUN[kind]
  const pageUrl = `${store.origin}/${kind}/${encodeURIComponent(item.slug)}`
  const summary = descriptionOf(item)
  const about = details.about ?? summary
  const showSummary =
    summary && plainText(summary) !== plainText(about ?? "").trim()
  const languages = details.languages.length
    ? details.languages
    : item.language
      ? [item.language]
      : []
  const mine = access.lifetime ? learnHref(kind, item) : null
  const cta = mine
    ? "Open it"
    : price === 0
      ? "Get it free"
      : access.active
        ? "Extend access"
        : access.owned
          ? "Renew access"
          : "Buy now"
  const carted = cart.find(sameRef({ kind, id: item.id }))
  const inCart = !carted
    ? null
    : (carted.plan ?? null) === planId
      ? "same"
      : "other"

  const startHref = (testId: number) => {
    const test = `/learn/item/${testId}`
    return token ? test : `/login?next=${encodeURIComponent(test)}`
  }
  const previewPages = (details.contents?.rows ?? []).reduce(
    (n, r) => n + (r.file?.free ?? 0),
    0
  )
  const firstFree = details.contents?.rows.find((r) => r.startId)?.startId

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
    ...(details.accessMonths && plans.length < 2
      ? [{ label: "Access", value: lengthLabel(details.accessMonths) }]
      : []),
  ]

  return (
    <div className={cn(CONTAINER, "pb-28 lg:pb-4")}>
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
            price: effectivePrice(item).toFixed(2),
            priceCurrency: "INR",
            availability: "https://schema.org/InStock",
            url: pageUrl,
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
      <div className="grid gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1fr)_23rem]">
        <header
          className={cn(
            "flex flex-col gap-3 full-bleed pt-4 pb-6 sm:gap-4 sm:pt-7 sm:pb-10",
            TONES[kind].band
          )}
        >
          <div className="flex items-center justify-between gap-3">
            <Link
              href={`/${section.path}`}
              className="inline-flex w-fit items-center gap-1 rounded-sm text-sm font-medium outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/40 sm:text-base"
            >
              <ChevronLeft className="size-4" aria-hidden />
              All {section.label.toLowerCase()}
            </Link>
            <ShareButton
              url={pageUrl}
              title={item.title}
              what={`${kind === "notes" ? "these" : "this"} ${noun}`}
              storeName={store.name}
            />
          </div>
          <p
            className={cn(
              "flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-semibold sm:mt-2 sm:gap-x-5 sm:text-base",
              TONES[kind].ink
            )}
          >
            <span className="inline-flex items-center gap-1.5">
              <SectionIcon kind={kind} />
              {noun.charAt(0).toUpperCase() + noun.slice(1)}
            </span>
            {item.examName && <span>{item.examName}</span>}
          </p>
          <h1 className="text-2xl leading-[1.15] font-bold tracking-[-0.02em] text-balance sm:text-[clamp(1.75rem,3.8vw,2.75rem)] sm:leading-[1.08]">
            {item.title}
          </h1>
          {showSummary && (
            <p className="max-w-[68ch] text-[0.9375rem] leading-relaxed text-pretty sm:text-lg sm:leading-normal">
              {plainText(summary)}
            </p>
          )}
          <ul className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm font-medium sm:gap-x-5 sm:gap-y-2 sm:text-base">
            {rating && (
              <li>
                <a
                  href="#reviews-section"
                  className="flex items-center gap-1.5 rounded-sm outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/40"
                >
                  <Star className="size-4 fill-star text-star" aria-hidden />
                  <span className="font-bold">{rating.value}</span>
                  <span>
                    ({rating.count} {rating.count === 1 ? "rating" : "ratings"})
                  </span>
                </a>
              </li>
            )}
            {learners >= 10 && (
              <li className="flex items-center gap-1.5">
                <Users className="size-4" aria-hidden />
                {learners.toLocaleString("en-IN")} enrolled
              </li>
            )}
            {languages.length > 0 && (
              <li className="flex items-center gap-1.5">
                <Languages className="size-4" aria-hidden />
                {languages.join(", ")}
              </li>
            )}
          </ul>
          <FactTable
            facts={facts}
            kind={kind}
            className="w-fit max-w-full divide-border bg-background [&_span:first-child]:text-xl sm:[&_span:first-child]:text-2xl [&_span:last-child]:text-[0.8125rem] sm:[&_span:last-child]:text-sm [&>li]:px-4 [&>li]:py-2.5 max-sm:[&>li]:flex-auto sm:[&>li]:min-w-28"
          />
        </header>

        <aside
          id="buy"
          className="relative z-10 scroll-mt-24 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:pt-7"
        >
          <div className="overflow-hidden rounded-2xl bg-card shadow-card lg:sticky lg:top-[calc(5rem+var(--headline))]">
            <Cover item={item} kind={kind} className="border-b" />
            <div className="flex flex-col gap-4 p-5">
              <div className="flex flex-col gap-1">
                <Price item={offer} size="lg" />
                {saved > 0 && (
                  <p className="text-base font-medium text-saving-foreground">
                    You save {rupees(saved)}
                  </p>
                )}
              </div>
              {sample > 0 && (
                <div className="flex flex-col gap-2.5 rounded-md bg-paper-free p-3 text-[0.9375rem] leading-snug text-paper-free-ink">
                  <p className="flex items-start gap-2">
                    <Gift className="mt-0.5 size-4 shrink-0" aria-hidden />
                    <span>
                      <span className="font-bold">
                        {sample} {sample === 1 ? "test is" : "tests are"} free
                      </span>{" "}
                      to try before you buy.
                    </span>
                  </p>
                  {firstFree && (
                    <Link
                      href={startHref(firstFree)}
                      className={cn(
                        buttonVariants({ variant: "outline", size: "lg" }),
                        "h-11 w-full text-base text-foreground"
                      )}
                    >
                      Start a free test
                    </Link>
                  )}
                </div>
              )}
              {previewPages > 0 && (
                <div className="flex flex-col gap-2.5 rounded-md bg-paper-free p-3 text-[0.9375rem] leading-snug text-paper-free-ink">
                  <p className="flex items-start gap-2">
                    <Gift className="mt-0.5 size-4 shrink-0" aria-hidden />
                    <span>
                      <span className="font-bold">
                        {previewPages.toLocaleString("en-IN")}{" "}
                        {previewPages === 1 ? "page is" : "pages are"} free
                      </span>{" "}
                      to read{price > 0 && " before you buy"}.
                    </span>
                  </p>
                  <a
                    href="#preview"
                    className={cn(
                      buttonVariants({ variant: "outline", size: "lg" }),
                      "h-11 w-full text-base text-foreground"
                    )}
                  >
                    Read the free preview
                  </a>
                </div>
              )}
              {purchase.length > 0 && (
                <dl className="flex flex-col gap-2 text-[0.9375rem]">
                  {purchase.map((p) => (
                    <div key={p.label} className="flex justify-between gap-4">
                      <dt className="text-muted-foreground">{p.label}</dt>
                      <dd className="text-end font-medium">{p.value}</dd>
                    </div>
                  ))}
                </dl>
              )}
              {access.expiresAt && (
                <p className="rounded-md bg-saving p-3 text-[0.9375rem] leading-snug text-saving-foreground">
                  {access.active ? (
                    <>
                      <span className="font-bold">
                        You have access until {accessDate(access.expiresAt)}.
                      </span>{" "}
                      A new period starts when that one ends.{" "}
                      <Link
                        href={learnHref(kind, item)}
                        className="font-semibold underline"
                      >
                        Open it
                      </Link>
                    </>
                  ) : (
                    <>
                      <span className="font-bold">
                        Your access ended on {accessDate(access.expiresAt)}.
                      </span>{" "}
                      Buy again to carry on where you left off.
                    </>
                  )}
                </p>
              )}
              {!mine && plans.length > 1 && (
                <PlanPicker plans={plans} chosen={planId} />
              )}
              {mine ? (
                <div className="flex flex-col gap-2.5">
                  <p className="text-base font-semibold">
                    This is in your account.
                  </p>
                  <Link
                    href={mine}
                    className={cn(
                      buttonVariants({ size: "lg" }),
                      "h-12 w-full text-base"
                    )}
                  >
                    {cta}
                  </Link>
                </div>
              ) : price === 0 ? (
                <ClaimButton kind={kind} slug={item.slug} label={cta} />
              ) : (
                // Held while a picked plan loads, so nobody buys the plan before it.
                <div className="flex flex-col gap-2.5 peer-aria-busy:pointer-events-none peer-aria-busy:opacity-60">
                  <Link
                    href={checkoutPath({
                      kind,
                      slug: item.slug,
                      plan: planId ?? undefined,
                    })}
                    prefetch={false}
                    className={cn(
                      buttonVariants({ size: "lg" }),
                      "h-12 w-full text-base"
                    )}
                  >
                    {cta}
                  </Link>
                  {isCartKind(kind) && (
                    <AddToCart
                      kind={kind}
                      slug={item.slug}
                      plan={planId}
                      inCart={inCart}
                    />
                  )}
                </div>
              )}
              {best && (
                <Link
                  href={`/bundle/${encodeURIComponent(best.bundle.slug)}`}
                  className="group flex flex-col gap-1 rounded-md bg-paper-bundle p-3.5 outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
                >
                  <span className="flex items-center gap-1.5 text-[0.9375rem] font-bold text-paper-bundle-ink">
                    <Package className="size-4" aria-hidden />
                    {best.saving > 0
                      ? `Save ${best.saving}% with a bundle`
                      : "Also in a bundle"}
                  </span>
                  <span className="line-clamp-2 text-[0.9375rem] leading-snug font-medium group-hover:underline">
                    {best.bundle.title}
                  </span>
                  <span className="text-[0.9375rem]">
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
              <ul className="flex flex-col gap-2.5 border-t pt-4 text-[0.9375rem] leading-snug text-muted-foreground">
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

        <div className="flex min-w-0 flex-col gap-8 sm:gap-10">
          {details.learn.length > 0 && (
            <section
              aria-labelledby="learn"
              className="rounded-lg border bg-card p-5 sm:p-6"
            >
              <Heading id="learn">What you will learn</Heading>
              <ul className="mt-4 grid gap-x-8 gap-y-3 text-base leading-snug md:grid-cols-2">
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
              <p className="mt-1 text-base text-muted-foreground">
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

          {kind === "notes" && details.contents && (
            <section
              id="preview"
              aria-labelledby="contents"
              className="scroll-mt-32 lg:scroll-mt-24"
            >
              <Heading id="contents">{details.contents.heading}</Heading>
              <NotesFiles
                productId={item.id}
                rows={details.contents.rows}
                cta={cta}
              />
            </section>
          )}

          {details.freeTexts.length > 0 && (
            <section aria-labelledby="free-texts">
              <Heading id="free-texts">Free text notes</Heading>
              <FreeTexts texts={details.freeTexts} />
            </section>
          )}

          {kind !== "notes" && details.contents && (
            <section aria-labelledby="contents">
              <Heading id="contents">{details.contents.heading}</Heading>
              <ContentList
                rows={details.contents.rows}
                folders={details.contents.folders ?? []}
                numbered={kind === "test" || kind === "course"}
                linkable={linkable}
                startHref={startHref}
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
                className={cn("mt-4 max-w-[70ch]", PROSE, TABLES)}
              />
            </section>
          )}

          <ReviewsSection
            reviews={details.reviews}
            average={rating ? Number(rating.value) : null}
            count={rating?.count ?? 0}
            storeName={store.name}
            writeHref={
              access.active && isReviewKind(kind)
                ? `${learnHref(kind, item)}?review=1`
                : null
            }
          />

          {details.requirements.length > 0 && (
            <section aria-labelledby="requirements">
              <Heading id="requirements">Before you start</Heading>
              <ul className="mt-4 flex max-w-[70ch] list-disc flex-col gap-1.5 ps-5 text-base">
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
            className="text-[1.375rem] font-bold tracking-[-0.01em] sm:text-[1.75rem]"
          >
            You may also like
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            {similar.map((p, n) => (
              <ProductCard
                key={`${p.kind}-${p.item.id}`}
                item={p.item}
                kind={p.kind}
                n={n}
              />
            ))}
          </div>
        </section>
      )}

      <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-background px-4 py-3 lg:hidden">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
          <div className="min-w-0">
            <Price item={offer} />
          </div>
          <a
            href="#buy"
            className={cn(
              buttonVariants({ size: "lg" }),
              "h-11 px-6 text-base"
            )}
          >
            {cta}
          </a>
        </div>
      </div>
    </div>
  )
}

type ContentListProps = {
  rows: ContentRow[]
  numbered: boolean
  linkable: (row: ContentRow) => boolean
  startHref: (testId: number) => string
}

function ContentList({
  folders,
  rows,
  ...rest
}: ContentListProps & { folders: Folder[] }) {
  return (
    <div className="mt-4">
      <FolderList
        tree={folderTree(folders, rows, (r) => r.folderId)}
        note={(f) => `${f.count} ${f.count === 1 ? "test" : "tests"}`}
        items={(own) => <ContentRows rows={own} {...rest} />}
      />
    </div>
  )
}

function ContentRows({
  rows,
  numbered,
  linkable,
  startHref,
}: ContentListProps) {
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
      start={row.startId ? startHref(row.startId) : null}
    />
  )
  return (
    <div>
      <ol className="divide-y">{first.map(render)}</ol>
      {rest.length > 0 && (
        <details className="group border-t">
          <summary className="flex cursor-pointer list-none items-center justify-center gap-1 px-4 py-3 text-base font-semibold text-primary outline-none group-open:hidden hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/40 [&::-webkit-details-marker]:hidden">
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
  start,
}: {
  row: ContentRow
  n: number | null
  href: string | null
  start: string | null
}) {
  const body = (
    <>
      {n !== null ? (
        <span className="flex h-8 min-w-8 shrink-0 items-center justify-center rounded-full border-[1.5px] border-input px-1 text-sm font-semibold tabular-nums">
          {n}
        </span>
      ) : row.kind ? (
        <SectionBadge kind={row.kind} className="size-8" />
      ) : null}
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span
          className={cn(
            "text-[0.9375rem] leading-snug font-medium sm:text-[1.0625rem]",
            href && "group-hover:text-primary group-hover:underline"
          )}
        >
          {row.title}
        </span>
        {row.meta.length > 0 && (
          <span className="text-sm text-muted-foreground">
            {row.meta.join(", ")}
          </span>
        )}
      </span>
      {row.free && !start && (
        <span className="mt-0.5 shrink-0 rounded-md bg-paper-free px-2 py-0.5 text-sm font-semibold text-paper-free-ink">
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
        <div
          className={cn(
            "flex items-start gap-3 px-4 py-3",
            start && "flex-wrap sm:flex-nowrap sm:items-center"
          )}
        >
          {body}
          {start && (
            <Link
              href={start}
              aria-label={`Start free test: ${row.title}`}
              className={cn(
                buttonVariants({ variant: "outline" }),
                "max-sm:ms-11 max-sm:basis-[calc(100%-2.75rem)]"
              )}
            >
              Start free test
            </Link>
          )}
        </div>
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
      className="group flex gap-4 rounded-2xl bg-card p-3 shadow-card transition-shadow outline-none hover:shadow-card-hover focus-visible:ring-3 focus-visible:ring-ring sm:p-4"
    >
      <Cover
        item={bundle}
        kind="bundle"
        className="w-28 shrink-0 self-start rounded-md sm:w-44"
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
