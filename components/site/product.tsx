import { Gift, Star, Users } from "lucide-react"
import Link from "next/link"
import {
  effectivePrice,
  factsOf,
  freeSampleOf,
  learnersOf,
  subjectsOf,
  type Fact,
  KIND_NOUN,
  listPrice,
  ratingOf,
  rupees,
  savingPercent,
  type Item,
  type Kind,
} from "@/lib/product"
import { cn } from "@/lib/utils"
import { TONES } from "./tone"

type CoverItem = Pick<
  Item,
  "title" | "thumbnailUrl" | "thumbnailImageUrl" | "category"
>

export function imageOf(item: CoverItem) {
  return item.thumbnailImageUrl || item.thumbnailUrl || null
}

// Items without artwork get a printed-booklet cover in the paper colour of their type.
export function Cover({
  item,
  kind,
  className,
}: {
  item: CoverItem
  kind: Kind
  className?: string
}) {
  const image = imageOf(item)
  const { paper, ink } = TONES[kind]
  return (
    <div
      className={cn(
        "relative aspect-video w-full overflow-hidden",
        paper,
        className
      )}
    >
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={image}
          alt=""
          loading="lazy"
          className="size-full object-cover"
        />
      ) : (
        <div
          className={cn(
            "absolute inset-2 flex flex-col justify-between gap-1 rounded-lg border border-current p-2.5 sm:inset-3 sm:p-3",
            ink
          )}
        >
          <span className="line-clamp-3 text-base leading-[1.15] font-bold sm:text-lg">
            {item.title}
          </span>
          <span className="truncate text-xs font-medium first-letter:uppercase sm:text-sm">
            {item.category || KIND_NOUN[kind]}
          </span>
        </div>
      )}
    </div>
  )
}

export function Price({
  item,
  size = "md",
}: {
  item: Item
  size?: "md" | "lg"
}) {
  const price = effectivePrice(item)
  const list = listPrice(item)
  const saving = savingPercent(item)
  return (
    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
      <span
        className={cn(
          "leading-none font-bold tabular-nums",
          size === "lg" ? "text-4xl" : "text-[1.375rem]",
          price === 0 && "text-primary"
        )}
      >
        {rupees(price)}
      </span>
      {saving > 0 && (
        <>
          <s
            className={cn(
              "text-muted-foreground",
              size === "lg" ? "text-base" : "text-sm"
            )}
          >
            {rupees(list)}
          </s>
          <span className="rounded-md bg-saving px-1.5 py-0.5 text-xs font-semibold text-saving-foreground">
            {saving}% off
          </span>
        </>
      )}
    </div>
  )
}

// The counts a buyer compares, set like the details table on a question booklet.
export function FactTable({
  facts,
  kind,
  className,
}: {
  facts: Fact[]
  kind: Kind
  className?: string
}) {
  if (!facts.length) return null
  return (
    <ul
      className={cn(
        "flex divide-x divide-background rounded-lg",
        TONES[kind].paper,
        TONES[kind].ink,
        className
      )}
    >
      {facts.map((f) => {
        const [, figure, unit] = f.value.match(/^([\d,.]+) (.+)$/) ?? []
        return (
          <li
            key={f.label}
            className="flex min-w-0 flex-1 flex-col px-2 py-1.5 leading-tight sm:px-2.5"
          >
            <span className="text-[1.0625rem] font-bold tabular-nums">
              {figure ?? f.value}
            </span>
            <span className="truncate text-xs font-medium">
              {unit ?? f.label}
            </span>
          </li>
        )
      })}
    </ul>
  )
}

export function ProductCard({ item, kind }: { item: Item; kind: Kind }) {
  const facts = factsOf(item)
    .filter((f) => f.label !== "Language")
    .slice(0, 3)
  const rating = ratingOf(item)
  const learners = learnersOf(item)
  const sample = freeSampleOf(item)
  const subjects = subjectsOf(item)
  const context = [item.examName || item.category, item.language].filter(
    Boolean
  )

  return (
    <Link
      href={`/${kind}/${item.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-2xl bg-card shadow-card transition-shadow outline-none hover:shadow-card-hover focus-visible:ring-3 focus-visible:ring-ring"
    >
      <Cover item={item} kind={kind} />
      <div className="flex flex-1 flex-col gap-2 p-3 sm:p-4">
        <div className="flex flex-col gap-0.5">
          {context.length > 0 && (
            <p
              className={cn(
                "text-[0.8125rem] leading-snug font-semibold",
                TONES[kind].ink
              )}
            >
              {context.join(", ")}
            </p>
          )}
          <h3 className="line-clamp-2 text-base leading-tight font-semibold group-hover:text-primary group-hover:underline sm:text-lg sm:leading-tight">
            {item.title}
          </h3>
        </div>
        {subjects.length > 0 && (
          <p className="hidden truncate text-[0.8125rem] text-muted-foreground sm:block">
            Covers {subjects.slice(0, 2).join(", ")}
            {subjects.length > 2 && ` and ${subjects.length - 2} more`}
          </p>
        )}
        <div className="mt-auto flex flex-col gap-2.5 pt-1">
          <FactTable
            facts={facts}
            kind={kind}
            className="max-sm:[&>li:nth-child(n+3)]:hidden"
          />
          {sample > 0 && (
            <p className="flex items-center gap-1.5 text-sm font-semibold text-primary">
              <Gift className="size-4 shrink-0" aria-hidden />
              {sample} free {sample === 1 ? "test" : "tests"} to try
            </p>
          )}
          <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-1.5">
            <Price item={item} />
            {rating ? (
              <span className="inline-flex items-center gap-1 text-sm leading-none font-semibold">
                <Star className="size-3.5 fill-star text-star" aria-hidden />
                {rating.value}
                <span className="font-normal text-muted-foreground">
                  ({rating.count})
                </span>
              </span>
            ) : learners >= 10 ? (
              <span className="inline-flex items-center gap-1 text-[0.8125rem] leading-none text-muted-foreground">
                <Users className="size-3.5" aria-hidden />
                {learners.toLocaleString("en-IN")} enrolled
              </span>
            ) : null}
          </div>
        </div>
      </div>
    </Link>
  )
}
