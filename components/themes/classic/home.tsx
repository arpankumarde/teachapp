import { Video } from "lucide-react"
import Link from "next/link"
import { Fragment } from "react"
import { FollowCard } from "@/app/about/follow-card"
import { Banners } from "@/components/site/banners"
import { ProductGrid } from "@/components/site/catalogue"
import { NewStore } from "@/components/site/new-store"
import { PostGrid } from "@/components/site/posts"
import { ProductCard } from "@/components/site/product-card"
import { ReviewCard } from "@/components/site/reviews"
import { SectionBadge } from "@/components/site/section-icon"
import { CONTAINER } from "@/components/site/shell"
import { TONES } from "@/components/site/tone"
import { allPostsPath } from "@/lib/posts"
import { rupees } from "@/lib/product"
import { cn } from "@/lib/utils"
import { postsHeading, type HomeData } from "../home-data"

const PREVIEW = 8
const FREE_PICKS = 4
const LATEST_POSTS = 3

export function ClassicHome({
  store,
  teacherName,
  shelves,
  index,
  freePicks: allFreePicks,
  freeCount,
  trust,
  subjects,
  intro,
  socials,
  follow,
  slides,
  live,
  quotes,
  posts,
}: HomeData) {
  const freePicks = allFreePicks.slice(0, FREE_PICKS)
  return (
    <>
      {slides.length > 0 && (
        <div className={cn(CONTAINER, "pt-4 sm:pt-6")}>
          <Banners
            slides={slides}
            variant={store.banners.length ? "banner" : "artwork"}
          />
        </div>
      )}

      {shelves.length > 0 ? (
        <>
          <section
            aria-labelledby="store-heading"
            className={cn(CONTAINER, "pt-6 pb-8 sm:pt-8")}
          >
            <div className="rounded-2xl border bg-card p-5 sm:p-7">
              <div className="flex max-w-2xl flex-col gap-3">
                <h1
                  id="store-heading"
                  className="text-[clamp(1.375rem,2.6vw,1.875rem)] leading-snug font-bold tracking-tight text-balance"
                >
                  {store.tagline ? (
                    <>
                      <span className="sr-only">{store.name}: </span>
                      {store.tagline}
                    </>
                  ) : (
                    store.name
                  )}
                </h1>
                {(store.displayName !== store.name || trust.length > 0) && (
                  <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-muted-foreground">
                    {store.displayName !== store.name && (
                      <li className="font-medium text-foreground">
                        By {store.displayName}
                      </li>
                    )}
                    {trust.map(({ icon: Icon, text }) => (
                      <li key={text} className="flex items-center gap-1.5">
                        <Icon className="size-4 text-primary" aria-hidden />
                        {text}
                      </li>
                    ))}
                  </ul>
                )}
                {subjects.length > 0 && (
                  <ul
                    aria-label="Subjects taught"
                    className="mt-1 flex flex-wrap gap-1.5"
                  >
                    {subjects.map((s) => (
                      <li
                        key={s}
                        className="rounded-md border px-2 py-0.5 text-xs font-medium text-foreground"
                      >
                        {s}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {index.length > 0 && (
              <nav
                aria-label="What this store offers"
                className="mt-4 hidden sm:block"
              >
                <ul className="grid grid-cols-[repeat(auto-fit,minmax(12.5rem,1fr))] gap-2 sm:gap-3">
                  {index.map((row) => (
                    <li key={row.href}>
                      <Link
                        href={row.href}
                        className="group flex h-full items-center gap-3 rounded-xl border bg-card px-3 py-2.5 outline-none hover:border-primary focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-ring/30"
                      >
                        <SectionBadge kind={row.kind} />
                        <span className="min-w-0 flex-1 truncate font-semibold group-hover:text-primary">
                          {row.label}
                        </span>
                        <span className="shrink-0 rounded-full bg-tint px-2 py-0.5 text-sm font-semibold text-primary tabular-nums">
                          {row.count}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            )}
          </section>

          <div className={cn(CONTAINER, "flex flex-col gap-14 pt-2")}>
            {shelves.map((s, n) => (
              <Fragment key={s.kind}>
                <section
                  aria-labelledby={`latest-${s.kind}`}
                  className="flex flex-col gap-5"
                >
                  <div className="flex items-center gap-3">
                    <SectionBadge kind={s.kind} />
                    <h2
                      id={`latest-${s.kind}`}
                      className="text-2xl font-bold tracking-[-0.01em] sm:text-[1.75rem]"
                    >
                      {s.label}
                    </h2>
                    {s.items.length > PREVIEW && (
                      <Link
                        href={`/${s.path}`}
                        className="ms-auto rounded-sm text-base font-semibold text-primary outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/40"
                      >
                        See all {s.items.length}
                      </Link>
                    )}
                  </div>
                  <ProductGrid
                    items={s.items.slice(0, PREVIEW)}
                    kind={s.kind}
                  />
                </section>
                {n === 0 && freePicks.length > 0 && (
                  <section
                    aria-labelledby="try-free"
                    className={cn(
                      "flex flex-col gap-5 full-bleed py-10",
                      TONES.free.band
                    )}
                  >
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <h2
                        id="try-free"
                        className="text-2xl font-bold tracking-[-0.01em] sm:text-[1.75rem]"
                      >
                        Try before you buy
                      </h2>
                      <p className="order-last w-full text-lg">
                        Free tests and notes from {store.name}, open after a
                        quick sign in.
                      </p>
                      {freeCount > FREE_PICKS && (
                        <Link
                          href="/free"
                          className="ms-auto rounded-sm text-base font-semibold text-primary outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/40"
                        >
                          See all {freeCount}
                        </Link>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
                      {freePicks.map(({ item, kind }) => (
                        <ProductCard
                          key={`${kind}-${item.id}`}
                          item={item}
                          kind={kind}
                        />
                      ))}
                    </div>
                  </section>
                )}
              </Fragment>
            ))}
          </div>
        </>
      ) : (
        <NewStore
          store={store}
          facts={trust}
          subjects={subjects}
          intro={intro}
          socials={socials}
          follow={<FollowCard storeName={store.name} {...follow} />}
        />
      )}

      {live !== null && (
        <section className={cn(CONTAINER, "mt-16")}>
          <div className="flex flex-col gap-6 rounded-lg bg-primary px-6 py-8 text-primary-foreground sm:flex-row sm:items-center sm:px-10 sm:py-10">
            <Video className="size-10 shrink-0" aria-hidden />
            <div className="flex flex-col gap-1 sm:me-auto">
              <h2 className="text-2xl font-bold tracking-tight">
                1:1 live classes with {teacherName}
              </h2>
              <p className="text-lg">
                Trial classes from {rupees(live)}. Pick a slot that suits you.
              </p>
            </div>
            <Link
              href="/one-on-one"
              className="inline-flex h-12 w-fit shrink-0 items-center rounded-lg bg-background px-6 text-base font-semibold text-primary outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-footer-muted"
            >
              Book a class
            </Link>
          </div>
        </section>
      )}

      {quotes.length > 0 && (
        <section
          aria-labelledby="students"
          className={cn(CONTAINER, "mt-16 flex flex-col gap-4")}
        >
          <div>
            <h2
              id="students"
              className="text-2xl font-bold tracking-[-0.01em] sm:text-[1.75rem]"
            >
              What students say
            </h2>
          </div>
          <ul className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {quotes.map((q) => (
              <li key={`${q.item.id}-${q.id}`} className="min-w-0">
                <Link
                  href={`/test/${encodeURIComponent(q.item.slug)}#reviews-section`}
                  className="block h-full rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/40 [&>article]:h-full hover:[&>article]:border-primary"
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
          className={cn(CONTAINER, "mt-16 flex flex-col gap-5")}
        >
          <div className="flex items-center gap-3">
            <h2
              id="blog"
              className="text-2xl font-bold tracking-[-0.01em] sm:text-[1.75rem]"
            >
              {postsHeading(posts)}
            </h2>
            {posts.length > LATEST_POSTS && (
              <Link
                href={allPostsPath(posts)}
                className="ms-auto rounded-sm text-base font-semibold text-primary outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/40"
              >
                See all {posts.length}
              </Link>
            )}
          </div>
          <PostGrid posts={posts.slice(0, LATEST_POSTS)} heading="h3" />
        </section>
      )}

      {shelves.length > 0 && intro && (
        <section
          aria-labelledby="about"
          data-flush
          className="mt-16 bg-tint py-14"
        >
          <div className={cn(CONTAINER, "[&>*]:max-w-3xl")}>
            <h2
              id="about"
              className="text-[clamp(1.75rem,3.5vw,2.5rem)] leading-tight font-bold tracking-[-0.02em]"
            >
              About {store.name}
            </h2>
            <p className="mt-4 text-lg leading-relaxed text-pretty">{intro}</p>
            <Link
              href="/about"
              className="mt-5 inline-flex rounded-sm text-lg font-semibold text-primary outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/40"
            >
              Read more and get in touch
            </Link>
          </div>
        </section>
      )}
    </>
  )
}
