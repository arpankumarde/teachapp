import { Search } from "lucide-react"
import { imageOf } from "@/components/site/product"
import { CONTAINER } from "@/components/site/shell"
import type { Tone } from "@/components/site/tone"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { learnersOf, type Item, type Kind, type Shelf } from "@/lib/product"
import { cn, unbroken } from "@/lib/utils"
import type { HomeData } from "../home-data"
import { LeadBlock, SideBlock } from "./hero-card"

type Display = { item: Item; kind: Kind }

const FEATURED = 4
// Longer taglines are set smaller, so they still take about two lines.
const LONG_TAGLINE = 80
const SIDE_TONES: Tone[] = ["bundle", "course", "free"]

// A mix: the most popular product of each section in turn, those with artwork first.
function featuredFrom(shelves: Shelf[]): Display[] {
  const queues = shelves.map((s) =>
    s.items
      .map((item) => ({ item, kind: s.kind }))
      .sort(
        (a, b) =>
          Number(!!imageOf(b.item)) - Number(!!imageOf(a.item)) ||
          learnersOf(b.item) - learnersOf(a.item)
      )
  )
  const picked: Display[] = []
  for (let i = 0; picked.length < FEATURED; i++) {
    const row = queues.flatMap((q) => (q[i] ? [q[i]] : []))
    if (!row.length) break
    picked.push(...row)
  }
  return picked.slice(0, FEATURED)
}

// Roughly how wide the name is set in the heading's font, in ems. Marks drawn
// above or below a letter add nothing; vowel signs beside it, as in Hindi, do.
function widthInEms(name: string) {
  let ems = 0
  for (const ch of name) {
    if (/\p{Mn}/u.test(ch)) continue
    if (/\p{Mc}/u.test(ch)) ems += 0.4
    else if (/\s/.test(ch)) ems += 0.22
    else if (/[MWmw]/.test(ch)) ems += 0.85
    else if (/[\p{Lu}\p{N}]/u.test(ch)) ems += 0.65
    else if (/\p{Script=Latin}/u.test(ch)) ems += 0.5
    else ems += 0.7
  }
  return Math.max(ems, 1)
}

// The top of the store, as blocks of flat colour on one grid: whose store it is and a
// search, the lead product beside it, and three more below.
export function Storefront({
  store,
  shelves,
  trust,
  subjects,
}: Pick<HomeData, "store" | "shelves" | "trust" | "subjects">) {
  const [lead, ...rest] = featuredFrom(shelves)
  return (
    <section
      aria-labelledby="store-heading"
      className={cn(CONTAINER, "grid gap-3 pt-3 sm:gap-4 sm:pt-6")}
    >
      <div className="grid gap-3 sm:gap-4 lg:grid-cols-[minmax(0,1.42fr)_minmax(0,1fr)]">
        <div className="flex flex-col justify-between gap-5 rounded-3xl bg-paper-test p-5 sm:gap-9 sm:rounded-[2rem] sm:p-10 lg:p-12">
          <div className="flex items-center gap-3 sm:gap-3.5">
            <Avatar className="size-11 shrink-0 sm:size-16">
              {store.avatarUrl && <AvatarImage src={store.avatarUrl} alt="" />}
              <AvatarFallback className="bg-primary text-xl font-bold text-primary-foreground sm:text-2xl">
                {store.name.slice(0, 1)}
              </AvatarFallback>
            </Avatar>
            <p className="text-sm leading-snug text-paper-test-ink sm:text-base">
              {store.displayName !== store.name && (
                <span className="block font-semibold">{store.displayName}</span>
              )}
              {subjects.length > 0 && (
                <span className="line-clamp-2 text-[0.8125rem] sm:text-[0.9375rem]">
                  {subjects.join(", ")}
                </span>
              )}
            </p>
          </div>

          <div className="@container">
            {/* Shrinks to keep the name on one line, so every store's card is about
                the same height. Past the smallest size it wraps to a second line. */}
            <h1
              id="store-heading"
              style={{
                fontSize: `clamp(var(--name-min), ${(100 / widthInEms(store.name)).toFixed(2)}cqi, min(6.6vw, 5.25rem))`,
              }}
              className="line-clamp-3 pb-[0.12em] leading-[0.98] font-extrabold tracking-[-0.045em] text-balance wrap-anywhere [--name-min:2rem] sm:[--name-min:2.75rem]"
            >
              {store.name}
            </h1>
            {store.tagline && (
              <p
                className={cn(
                  "mt-2.5 line-clamp-4 max-w-xl text-[0.9375rem] leading-relaxed text-pretty sm:mt-3 sm:line-clamp-3 sm:text-lg",
                  store.tagline.length <= LONG_TAGLINE && "sm:text-[1.375rem]"
                )}
              >
                {unbroken(store.tagline)}
              </p>
            )}
            <form
              action="/shop"
              role="search"
              className="relative mt-5 sm:mt-7"
            >
              <label htmlFor="store-search" className="sr-only">
                Search this store
              </label>
              <input
                id="store-search"
                name="q"
                type="search"
                maxLength={100}
                placeholder="Search this store"
                className="focus-visible:border-paper-test-edge focus-visible:ring-paper-test-edge/30 h-12 w-full rounded-full border border-transparent bg-card ps-5 pe-14 text-base outline-none placeholder:text-muted-foreground focus-visible:ring-3 sm:h-15 sm:ps-6 sm:pe-17 sm:text-lg"
              />
              <button
                type="submit"
                aria-label="Search"
                className="absolute end-1.5 top-1.5 flex size-9 items-center justify-center rounded-full border border-(--cta-line) bg-primary text-primary-foreground outline-none hover:bg-primary-hover focus-visible:ring-3 focus-visible:ring-ring/40 sm:size-12"
              >
                <Search className="size-4.5 sm:size-5" aria-hidden />
              </button>
            </form>
          </div>

          {trust.length > 0 && (
            <ul className="flex flex-wrap gap-x-4 gap-y-2 text-[0.8125rem] font-medium sm:gap-x-5 sm:gap-y-2.5 sm:text-[0.9375rem]">
              {trust.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-center gap-1.5 sm:gap-2">
                  <Icon
                    className="size-4 shrink-0 text-paper-test-ink sm:size-4.5"
                    aria-hidden
                  />
                  {text}
                </li>
              ))}
            </ul>
          )}
        </div>

        {lead && <LeadBlock {...lead} tone="notes" />}
      </div>

      {rest.length > 0 && (
        <ul
          aria-label="More featured products"
          className="grid gap-3 sm:auto-cols-fr sm:grid-flow-col sm:gap-4"
        >
          {rest.map(({ item, kind }, n) => (
            <li key={`${kind}-${item.id}`} className="min-w-0">
              <SideBlock item={item} kind={kind} tone={SIDE_TONES[n]} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
