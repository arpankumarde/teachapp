import {
  ArrowRight,
  Clock,
  FileText,
  Gift,
  HelpCircle,
  Languages,
  Layers,
  Star,
  Users,
  type LucideIcon,
} from "lucide-react"
import Link from "next/link"
import { imageOf } from "@/components/site/product"
import { SectionIcon } from "@/components/site/section-icon"
import {
  effectivePrice,
  factsOf,
  freeSampleOf,
  KIND_NOUN,
  learnersOf,
  listPrice,
  ratingOf,
  rupees,
  savingPercent,
  type Item,
  type Kind,
} from "@/lib/product"
import { cn } from "@/lib/utils"
import { Wave } from "./art"
import { cycleTone, PALETTE } from "./tones"

const FACT_ICONS: Record<string, LucideIcon> = {
  Tests: Layers,
  Questions: HelpCircle,
  "Total time": Clock,
  Duration: Clock,
  Pages: FileText,
  Files: Layers,
  Included: Layers,
  Language: Languages,
}

// Inside a product card under 12rem wide (two to a row on a phone), the pieces below
// switch to a compact layout with @max-[12rem]/card.

// Product artwork, or a pastel cover with the title when there is none.
export function PlayfulCover({
  item,
  kind,
  className,
}: {
  item: Item
  kind: Kind
  className?: string
}) {
  const image = imageOf(item)
  if (image)
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={image}
        alt=""
        loading="lazy"
        className={cn("aspect-video w-full object-cover", className)}
      />
    )
  return (
    <span
      className={cn(
        "flex aspect-video w-full flex-col justify-between gap-1 overflow-hidden border border-(--tone-edge)/40 bg-(--tone) p-2.5 text-(--tone-ink)",
        className
      )}
    >
      <span className="flex items-center justify-between gap-2">
        <span className="flex size-7 items-center justify-center rounded-[0.6rem_0.6rem_0.6rem_0.25rem] border border-(--tone-edge) bg-card">
          <SectionIcon kind={kind} className="size-4" />
        </span>
        <span className="truncate rounded-full border border-(--tone-edge) bg-card px-2 py-0.5 text-[0.625rem] font-bold tracking-wide uppercase">
          {KIND_NOUN[kind]}
        </span>
      </span>
      <span className="line-clamp-2 font-heading text-sm leading-tight font-bold text-foreground @max-[12rem]/card:hidden">
        {item.title}
      </span>
      <Wave className="ms-auto shrink-0" />
    </span>
  )
}

export function Facts({ item, max = 3 }: { item: Item; max?: number }) {
  const facts = factsOf(item)
  // The language always shows, whatever else has to go.
  const language = facts.find((f) => f.label === "Language")
  const shown = facts
    .filter((f) => f !== language)
    .slice(0, language ? max - 1 : max)
  if (language) shown.push(language)
  if (!shown.length) return null
  return (
    <ul className="flex flex-wrap gap-x-3 gap-y-1 text-[0.8125rem] text-muted-foreground @max-[12rem]/card:block @max-[12rem]/card:text-xs @max-[12rem]/card:leading-normal">
      {shown.map((f) => {
        const Icon = FACT_ICONS[f.label] ?? Layers
        return (
          <li
            key={f.label}
            className="flex min-w-0 items-center gap-1 @max-[12rem]/card:inline @max-[12rem]/card:not-last:after:content-['\00a0·_']"
          >
            <Icon
              className="size-3.5 shrink-0 text-(--tone-edge) @max-[12rem]/card:hidden"
              aria-hidden
            />
            <span className="truncate">{f.value}</span>
          </li>
        )
      })}
    </ul>
  )
}

export function PlayfulPrice({
  item,
  large = false,
}: {
  item: Item
  large?: boolean
}) {
  const saving = savingPercent(item)
  return (
    <span className="flex min-w-0 flex-wrap items-baseline gap-x-1.5 gap-y-1">
      <span
        className={cn(
          "font-heading leading-none font-extrabold text-paper-notes-ink tabular-nums",
          large
            ? "text-2xl sm:text-3xl"
            : "text-lg sm:text-xl @max-[12rem]/card:text-base"
        )}
      >
        {rupees(effectivePrice(item))}
      </span>
      {saving > 0 && (
        <>
          <s className="text-[0.8125rem] text-muted-foreground sm:text-sm @max-[12rem]/card:text-xs">
            {rupees(listPrice(item))}
          </s>
          <span className="rounded-full bg-saving px-2 py-0.5 text-[0.6875rem] font-bold whitespace-nowrap text-saving-foreground @max-[12rem]/card:px-1.5">
            {saving}% off
          </span>
        </>
      )}
    </span>
  )
}

export function Popularity({ item }: { item: Item }) {
  const rating = ratingOf(item)
  const learners = learnersOf(item)
  if (rating)
    return (
      <span className="inline-flex shrink-0 items-center gap-1 text-[0.8125rem] font-semibold @max-[12rem]/card:gap-0.5 @max-[12rem]/card:text-xs">
        <Star className="size-3.5 fill-star text-star" aria-hidden />
        {rating.value}
        <span className="font-normal text-muted-foreground @max-[12rem]/card:sr-only">
          ({rating.count})
        </span>
      </span>
    )
  if (learners >= 10)
    return (
      <span className="inline-flex shrink-0 items-center gap-1 text-[0.8125rem] text-muted-foreground @max-[12rem]/card:gap-0.5 @max-[12rem]/card:text-xs">
        <Users className="size-3.5" aria-hidden />
        {learners.toLocaleString("en-IN")}
        <span className="@max-[12rem]/card:sr-only">enrolled</span>
      </span>
    )
  return null
}

export function PlayfulProductCard({
  item,
  kind,
  n,
}: {
  item: Item
  kind: Kind
  n?: number
}) {
  const sample = freeSampleOf(item)
  return (
    <Link
      href={`/${kind}/${item.slug}`}
      className={cn(
        "group @container/card flex h-full flex-col rounded-[1.125rem] border border-(--tone-edge)/60 bg-card p-1.5 shadow-[0_14px_24px_-20px_rgb(64_51_38/0.5)] transition-[translate,box-shadow] outline-none hover:shadow-[0_4px_0_0_var(--tone-pop)] focus-visible:ring-3 focus-visible:ring-ring motion-safe:hover:-translate-y-1 sm:rounded-[1.375rem] sm:p-2",
        n === undefined ? PALETTE[kind] : cycleTone(n)
      )}
    >
      <PlayfulCover
        item={item}
        kind={kind}
        className="rounded-xl sm:rounded-2xl"
      />
      <span className="flex flex-1 flex-col gap-2 px-1.5 pt-3 pb-1.5 @max-[12rem]/card:gap-1.5 @max-[12rem]/card:px-1 @max-[12rem]/card:pt-2 @max-[12rem]/card:pb-1">
        <span className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs font-semibold text-(--tone-ink) @max-[12rem]/card:flex-nowrap @max-[12rem]/card:text-[0.6875rem]">
          <span className="truncate first-letter:uppercase">
            {item.examName || item.category || KIND_NOUN[kind]}
          </span>
          <Popularity item={item} />
        </span>
        <h3 className="line-clamp-2 text-[0.9375rem] leading-snug font-bold tracking-[-0.01em] group-hover:text-primary @max-[12rem]/card:line-clamp-4 @max-[12rem]/card:text-[0.8125rem]">
          {item.title}
        </h3>
        <Facts item={item} />
        {sample > 0 && (
          <span className="flex w-fit items-center gap-1 rounded-full bg-paper-free px-2 py-0.5 text-xs font-semibold text-paper-free-ink">
            <Gift className="size-3.5 shrink-0" aria-hidden />
            {sample} free {sample === 1 ? "test" : "tests"}
          </span>
        )}
        <span className="mt-auto flex items-center justify-between gap-2 border-t border-dashed border-(--tone-edge)/50 pt-3 @max-[12rem]/card:pt-2">
          <PlayfulPrice item={item} />
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-(--tone-edge) bg-(--tone) text-(--tone-ink) transition-colors group-hover:bg-(--tone-pop) @max-[12rem]/card:hidden">
            <ArrowRight className="size-4" aria-hidden />
          </span>
        </span>
      </span>
    </Link>
  )
}
