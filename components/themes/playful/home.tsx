import { ArrowRight, Flame, Gift, Video } from "lucide-react"
import Link from "next/link"
import type { ReactNode } from "react"
import { FollowCard } from "@/app/about/follow-card"
import { Banners } from "@/components/site/banners"
import { NewStore } from "@/components/site/new-store"
import { PostGrid } from "@/components/site/posts"
import { ReviewCard } from "@/components/site/reviews"
import { imageOf } from "@/components/site/product"
import { SectionIcon } from "@/components/site/section-icon"
import { CONTAINER } from "@/components/site/shell"
import type { Tone } from "@/components/site/tone"
import { Avatar, AvatarImage } from "@/components/ui/avatar"
import { buttonVariants } from "@/components/ui/button"
import { allPostsPath } from "@/lib/posts"
import {
  freeSampleOf,
  KIND_NOUN,
  learnersOf,
  OTHER_EXAMS,
  rupees,
  type Item,
  type Kind,
  type Shelf,
} from "@/lib/product"
import { cn } from "@/lib/utils"
import { postsHeading, type HomeData } from "../home-data"
import { Blobs, KindArt, Squiggle } from "./art"
import { Facts, PlayfulCover, PlayfulPrice, Popularity } from "./product-card"
import { Rail } from "./rail"
import { Storefront } from "./storefront"
import { cycleTone, PALETTE } from "./tones"

const RAIL_SIZE = 10
// A shelf needs this many products before one is lifted out as its bestseller.
const FEATURE_FROM = 5
const EXAMS = 12
const LATEST_POSTS = 3

const BLURBS: Record<Kind, string> = {
  course: "Recorded lessons to watch at your own pace.",
  test: "Mock tests on the latest exam pattern, with solutions.",
  live: "Scheduled tests everyone takes together, with a rank.",
  notes: "PDF notes to read, print and revise from.",
  bundle: "Several products together at one lower price.",
}

function Panel({
  tone,
  id,
  title,
  lede,
  solo,
  children,
}: {
  tone: Tone
  id: string
  title: string
  lede: string
  // The only product there is. It sits beside the heading, in place of a row below it.
  solo?: { item: Item; kind: Kind } | null
  children?: ReactNode
}) {
  return (
    <section
      aria-labelledby={id}
      className={cn(
        "relative isolate overflow-hidden rounded-3xl border border-(--tone-edge)/35 bg-[color-mix(in_oklab,var(--tone)_45%,#fffdf9)] px-4 pt-5 pb-3.5 shadow-[0_18px_40px_-30px_rgb(64_51_38/0.4)] sm:px-8 sm:pt-8 sm:pb-6",
        PALETTE[tone]
      )}
    >
      <Blobs />
      <div
        className={cn(
          "relative flex flex-col gap-4 sm:gap-6",
          solo &&
            "lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)] lg:items-center lg:gap-8"
        )}
      >
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2
              id={id}
              className="text-[1.375rem] leading-tight font-extrabold tracking-[-0.02em] sm:text-[clamp(1.5rem,3vw,2rem)]"
            >
              {title}
            </h2>
            <Squiggle className="mt-1" />
            <p className="mt-1.5 text-sm text-muted-foreground sm:mt-2 sm:text-[0.9375rem]">
              {lede}
            </p>
          </div>
          <KindArt
            kind={tone}
            className={cn(
              "hidden w-20 shrink-0 min-[26rem]:block sm:w-32",
              solo && "sm:w-24 lg:hidden"
            )}
          />
        </div>
        {solo ? <SoloCard {...solo} /> : children}
      </div>
    </section>
  )
}

// A wide, short card for a section with a single product.
function SoloCard({ item, kind }: { item: Item; kind: Kind }) {
  const sample = freeSampleOf(item)
  return (
    <Link
      href={`/${kind}/${item.slug}`}
      className={cn(
        "group flex items-start gap-3.5 rounded-[1.375rem] border border-(--tone-edge)/60 bg-card p-2.5 shadow-[0_14px_24px_-20px_rgb(64_51_38/0.5)] transition-shadow outline-none hover:shadow-[0_4px_0_0_var(--tone-pop)] focus-visible:ring-3 focus-visible:ring-ring sm:items-center sm:gap-6",
        PALETTE[kind]
      )}
    >
      {imageOf(item) ? (
        <PlayfulCover
          item={item}
          kind={kind}
          className="w-28 shrink-0 rounded-xl sm:w-64 sm:rounded-2xl"
        />
      ) : (
        <span className="flex w-20 shrink-0 items-center justify-center self-stretch rounded-xl border border-(--tone-edge)/40 bg-(--tone) sm:w-44 sm:rounded-2xl">
          <KindArt kind={kind} className="w-14 sm:w-28" />
        </span>
      )}
      <span className="flex min-w-0 flex-1 flex-col gap-2 py-1 pe-1.5 sm:py-2 sm:pe-4">
        <span className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs font-semibold text-(--tone-ink)">
          <span className="truncate first-letter:uppercase">
            {item.examName || item.category || KIND_NOUN[kind]}
          </span>
          <Popularity item={item} />
        </span>
        <h3 className="line-clamp-2 text-[0.9375rem] leading-snug font-bold tracking-[-0.01em] group-hover:text-primary sm:text-xl">
          {item.title}
        </h3>
        <Facts item={item} max={4} />
        {sample > 0 && (
          <span className="flex w-fit items-center gap-1 rounded-full bg-paper-free px-2 py-0.5 text-xs font-semibold text-paper-free-ink">
            <Gift className="size-3.5 shrink-0" aria-hidden />
            {sample} free {sample === 1 ? "test" : "tests"}
          </span>
        )}
        <span className="mt-1 flex items-center justify-between gap-3 border-t border-dashed border-(--tone-edge)/50 pt-3">
          <PlayfulPrice item={item} />
          <span
            className={cn(
              buttonVariants(),
              "group-hover:bg-primary-hover max-sm:hidden"
            )}
          >
            View {KIND_NOUN[kind]}
          </span>
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-(--tone-edge) bg-(--tone) text-(--tone-ink) sm:hidden">
            <ArrowRight className="size-4" aria-hidden />
          </span>
        </span>
      </span>
    </Link>
  )
}

function Heading({
  id,
  children,
  more,
}: {
  id: string
  children: ReactNode
  more?: { href: string; label: string } | null
}) {
  return (
    <div className="flex items-end justify-between gap-4">
      <h2
        id={id}
        className="text-[1.375rem] leading-tight font-extrabold tracking-[-0.02em] sm:text-[clamp(1.5rem,3vw,2rem)]"
      >
        {children}
      </h2>
      {more && (
        <Link href={more.href} className={buttonVariants()}>
          {more.label}
        </Link>
      )}
    </div>
  )
}

// One panel with a cell per product type. Cells overlap by a pixel so that their
// lines meet, and each lays itself out by its own width.
function Sections({ index }: Pick<HomeData, "index">) {
  return (
    <nav
      aria-label="What this store offers"
      className="overflow-hidden rounded-[1.75rem] border bg-card"
    >
      <ul
        className={cn(
          "grid",
          index.length > 4
            ? "sm:grid-cols-3"
            : "sm:auto-cols-fr sm:grid-flow-col"
        )}
      >
        {index.map((row) => (
          <li
            key={row.href}
            className={cn(
              "@container -ms-px -mt-px border-s border-t",
              PALETTE[row.kind]
            )}
          >
            <Link
              href={row.href}
              className="group flex h-full flex-col gap-3.5 px-4 py-3 transition-colors outline-none hover:bg-(--tone) focus-visible:bg-(--tone) focus-visible:ring-3 focus-visible:ring-(--tone-edge) focus-visible:ring-inset sm:gap-4 sm:p-5 lg:py-7 @[15rem]:flex-row @[15rem]:items-center"
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-(--tone) text-(--tone-ink) transition-colors group-hover:bg-card group-focus-visible:bg-card sm:size-13 sm:rounded-2xl">
                <SectionIcon kind={row.kind} className="size-5 sm:size-6" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-heading text-base leading-tight font-bold tracking-[-0.01em] sm:text-lg">
                  {row.label}
                </span>
                <span className="mt-0.5 block text-[0.8125rem] text-muted-foreground group-hover:text-(--tone-ink) sm:mt-1 sm:text-[0.9375rem]">
                  {row.count} {row.count === 1 ? "product" : "products"}
                </span>
              </span>
              <ArrowRight
                className="hidden size-5 shrink-0 text-(--tone-ink) transition-transform motion-safe:group-hover:translate-x-1 @[15rem]:block"
                aria-hidden
              />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}

function Exams({ shelves }: { shelves: Shelf[] }) {
  const counts = new Map<string, number>()
  for (const item of shelves.flatMap((s) => s.items))
    if (item.examName && item.examName !== OTHER_EXAMS)
      counts.set(item.examName, (counts.get(item.examName) ?? 0) + 1)
  if (counts.size < 2) return null
  const exams = [...counts].sort((a, b) => b[1] - a[1]).slice(0, EXAMS)
  return (
    <section aria-labelledby="exams" className="flex flex-col gap-3 sm:gap-4">
      <Heading id="exams">Shop by exam</Heading>
      <ul className="flex flex-wrap gap-2 sm:gap-2.5">
        {exams.map(([name, count], n) => (
          <li key={name} className={cycleTone(n)}>
            <Link
              href={`/shop?exam=${encodeURIComponent(name)}`}
              className="flex items-center gap-2 rounded-[1.25rem_1.25rem_1.25rem_0.5rem] border border-(--tone-edge)/60 bg-(--tone) px-3 py-1.5 text-sm font-semibold text-(--tone-ink) transition-colors outline-none hover:bg-(--tone-pop) focus-visible:ring-3 focus-visible:ring-ring/40 sm:px-4 sm:py-2 sm:text-base"
            >
              {name}
              <span className="rounded-full bg-card px-1.5 text-xs tabular-nums sm:px-2 sm:text-sm">
                {count}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

// The product most students chose, once enough have for that to mean something.
function bestsellerOf(shelf: Shelf) {
  if (shelf.items.length < FEATURE_FROM) return null
  const top = shelf.items.reduce((a, b) =>
    learnersOf(b) > learnersOf(a) ? b : a
  )
  return learnersOf(top) >= 10 ? top : null
}

function Bestseller({ item, kind }: { item: Item; kind: Kind }) {
  return (
    <Link
      href={`/${kind}/${item.slug}`}
      className="group border-paper-bundle-edge/50 grid gap-4 rounded-[1.375rem] border bg-card p-2.5 shadow-[0_3px_0_0_var(--paper-bundle-pop)] outline-none focus-visible:ring-3 focus-visible:ring-ring sm:grid-cols-[15rem_minmax(0,1fr)] sm:items-center sm:gap-6 lg:grid-cols-[16rem_minmax(0,1fr)_auto]"
    >
      <PlayfulCover item={item} kind={kind} className="rounded-2xl" />
      <span className="flex flex-col gap-2.5 px-1.5 sm:px-0">
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="flex items-center gap-1 rounded-full bg-paper-bundle px-2.5 py-0.5 text-xs font-bold text-paper-bundle-ink">
            <Flame className="size-3.5" aria-hidden />
            Most enrolled
          </span>
          <Popularity item={item} />
        </span>
        <h3 className="line-clamp-2 text-base leading-snug font-bold tracking-[-0.01em] group-hover:text-primary sm:text-xl">
          {item.title}
        </h3>
        <Facts item={item} max={4} />
      </span>
      <span className="border-paper-bundle-edge/50 flex items-center border-dashed px-1.5 pb-2 max-lg:border-t max-lg:pt-3 sm:max-lg:col-span-2 lg:min-w-48 lg:self-stretch lg:border-s lg:px-6 lg:pb-0">
        <PlayfulPrice item={item} large />
      </span>
    </Link>
  )
}

function ShelfPanel({ shelf }: { shelf: Shelf }) {
  const { kind, label, path, items } = shelf
  const best = bestsellerOf(shelf)
  const rest = items.filter((i) => i !== best).slice(0, RAIL_SIZE)
  return (
    <Panel
      tone={kind}
      id={`latest-${kind}`}
      title={label}
      lede={BLURBS[kind]}
      solo={items.length === 1 ? { item: items[0], kind } : null}
    >
      {best && <Bestseller item={best} kind={kind} />}
      <Rail
        label={label.toLowerCase()}
        products={rest.map((item) => ({ item, kind }))}
        heading={
          best ? (
            <h3 className="text-base font-bold sm:text-lg">
              More {label.toLowerCase()}
            </h3>
          ) : null
        }
        more={
          items.length > 4
            ? { href: `/${path}`, label: `View all ${items.length}` }
            : null
        }
      />
    </Panel>
  )
}

export function PlayfulHome({
  store,
  teacherName,
  shelves,
  index,
  freePicks,
  freeCount,
  trust,
  stats,
  subjects,
  intro,
  socials,
  follow,
  slides,
  live,
  quotes,
  posts,
}: HomeData) {
  if (!shelves.length)
    return (
      <NewStore
        store={store}
        facts={trust}
        subjects={subjects}
        intro={intro}
        socials={socials}
        follow={<FollowCard storeName={store.name} {...follow} />}
      />
    )

  const [first, ...others] = shelves
  return (
    <>
      <Storefront
        store={store}
        shelves={shelves}
        stats={stats}
        subjects={subjects}
      />

      <div
        className={cn(CONTAINER, "flex flex-col gap-8 pt-7 sm:gap-12 sm:pt-12")}
      >
        {store.banners.length > 0 && (
          <Banners slides={slides} variant="banner" />
        )}

        <Sections index={index} />

        <Exams shelves={shelves} />

        <ShelfPanel shelf={first} />

        {freePicks.length > 0 && (
          <Panel
            tone="free"
            id="try-free"
            title="Try before you buy"
            lede={`Free from ${store.name}. ${freePicks.length === 1 ? "It opens" : "They open"} after a quick sign in.`}
            solo={freePicks.length === 1 ? freePicks[0] : null}
          >
            <Rail
              label="free products"
              products={freePicks.slice(0, RAIL_SIZE)}
              more={
                freeCount > 4
                  ? { href: "/free", label: `View all ${freeCount}` }
                  : null
              }
            />
          </Panel>
        )}

        {others.map((s) => (
          <ShelfPanel key={s.kind} shelf={s} />
        ))}

        {live !== null && (
          <section
            className={cn(
              "flex flex-col gap-4 rounded-3xl border border-(--tone-edge) bg-(--tone) p-5 sm:flex-row sm:items-center sm:gap-5 sm:px-8 sm:py-6",
              PALETTE.course
            )}
          >
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-(--tone-edge) bg-card text-(--tone-ink) sm:size-14 sm:rounded-2xl">
              <Video className="size-5.5 sm:size-7" aria-hidden />
            </span>
            <div className="sm:me-auto">
              <h2 className="text-lg leading-snug font-extrabold tracking-tight sm:text-2xl">
                1:1 live classes with {teacherName}
              </h2>
              <p className="mt-1 text-[0.9375rem] sm:text-base">
                Trial classes from {rupees(live)}. Pick a slot that suits you.
              </p>
            </div>
            <Link
              href="/one-on-one"
              className={cn(
                buttonVariants({ size: "lg" }),
                "w-fit px-5 sm:h-12 sm:px-6 sm:text-base"
              )}
            >
              Book a class
            </Link>
          </section>
        )}

        {quotes.length > 0 && (
          <section
            aria-labelledby="students"
            className="flex flex-col gap-3.5 sm:gap-5"
          >
            <Heading id="students">What students say</Heading>
            <ul className="grid gap-3 sm:gap-4 md:grid-cols-2 lg:grid-cols-3">
              {quotes.map((q, n) => (
                <li
                  key={`${q.item.id}-${q.id}`}
                  className={cn("min-w-0", cycleTone(n))}
                >
                  <Link
                    href={`/test/${encodeURIComponent(q.item.slug)}#reviews-section`}
                    className="block h-full rounded-[1.375rem] outline-none focus-visible:ring-3 focus-visible:ring-ring/40 [&>article]:h-full [&>article]:rounded-[1.375rem] [&>article]:border-(--tone-edge)/50 [&>article]:bg-[color-mix(in_oklab,var(--tone)_50%,white)] hover:[&>article]:border-(--tone-edge)"
                  >
                    <ReviewCard
                      review={{ ...q, context: q.item.title }}
                      storeName={store.name}
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {posts.length > 0 && (
          <section
            aria-labelledby="blog"
            className="flex flex-col gap-3.5 sm:gap-5"
          >
            <Heading
              id="blog"
              more={
                posts.length > LATEST_POSTS
                  ? { href: allPostsPath(posts), label: `View all ${posts.length}` }
                  : null
              }
            >
              {postsHeading(posts)}
            </Heading>
            <PostGrid posts={posts.slice(0, LATEST_POSTS)} heading="h3" />
          </section>
        )}

        {intro && (
          <section
            aria-labelledby="about"
            className={cn(
              "relative isolate overflow-hidden rounded-3xl border border-(--tone-edge)/40 bg-(--tone) p-5 sm:p-10",
              PALETTE.notes
            )}
          >
            <Blobs />
            <div className="relative flex flex-col gap-3.5 sm:flex-row sm:items-start sm:gap-8">
              {store.avatarUrl && (
                <Avatar className="size-14 shrink-0 ring-4 ring-card sm:size-28">
                  <AvatarImage src={store.avatarUrl} alt="" />
                </Avatar>
              )}
              <div className="max-w-3xl">
                <h2
                  id="about"
                  className="text-[1.375rem] leading-tight font-extrabold tracking-[-0.02em] sm:text-[clamp(1.5rem,3vw,2rem)]"
                >
                  About {store.name}
                </h2>
                <p className="mt-2 text-[0.9375rem] leading-relaxed text-pretty sm:mt-3 sm:text-lg">
                  {intro}
                </p>
                <Link
                  href="/about"
                  className={cn(
                    buttonVariants({ size: "lg" }),
                    "mt-4 px-5 sm:mt-5"
                  )}
                >
                  Read more and get in touch
                </Link>
              </div>
            </div>
          </section>
        )}
      </div>
    </>
  )
}
