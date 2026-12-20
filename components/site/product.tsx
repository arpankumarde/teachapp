import {
  CircleHelp,
  ClipboardList,
  Clock,
  FileText,
  Files,
  Gift,
  Languages,
  Layers,
  Star,
  Users,
  type LucideIcon,
} from "lucide-react"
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

type CoverItem = Pick<
  Item,
  "title" | "thumbnailUrl" | "thumbnailImageUrl" | "category"
>

export function imageOf(item: CoverItem) {
  return item.thumbnailImageUrl || item.thumbnailUrl || null
}

// Items without artwork get a printed-booklet cover built from their own details.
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
  return (
    <div
      className={cn(
        "relative aspect-video w-full overflow-hidden",
        image ? "bg-tint" : "bg-primary",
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
        <div className="absolute inset-3 flex flex-col gap-1 rounded-md border bg-background px-3 py-2 sm:inset-4 sm:gap-2 sm:px-4 sm:py-3">
          <span className="text-xs font-semibold text-primary capitalize">
            {item.category || KIND_NOUN[kind]}
          </span>
          <span className="line-clamp-3 text-sm leading-snug font-semibold text-foreground sm:text-base">
            {item.title}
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
          "font-bold tracking-tight",
          size === "lg" ? "text-3xl" : "text-lg",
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

const FACT_ICONS: Record<string, LucideIcon> = {
  Tests: ClipboardList,
  Questions: CircleHelp,
  Duration: Clock,
  "Total time": Clock,
  Pages: FileText,
  Files: Files,
  Included: Layers,
}

export function FactList({
  facts,
  className,
}: {
  facts: Fact[]
  className?: string
}) {
  return (
    <ul className={cn("flex flex-wrap gap-x-3 gap-y-1", className)}>
      {facts.map((f) => {
        const Icon = FACT_ICONS[f.label]
        return (
          <li key={f.label} className="flex items-center gap-1">
            {Icon && <Icon className="size-3.5 shrink-0" aria-hidden />}
            {f.value}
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
  const free = effectivePrice(item) === 0
  const subjects = subjectsOf(item)
  const context = item.examName || item.category

  return (
    <Link
      href={`/${kind}/${item.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-xl border bg-card transition-[border-color,box-shadow] outline-none hover:border-primary/40 hover:shadow-[0_6px_20px_-12px_rgb(31_92_71/0.45)] focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-ring/30"
    >
      <div className="relative">
        <Cover item={item} kind={kind} />
        {(free || sample > 0) && (
          <span
            className={cn(
              "absolute top-2 left-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold",
              free
                ? "bg-primary text-primary-foreground"
                : "border bg-background text-foreground"
            )}
          >
            <Gift className="size-3.5" aria-hidden />
            {free
              ? "Free"
              : `${sample} free ${sample === 1 ? "test" : "tests"}`}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-3 sm:p-4">
        {(context || item.language) && (
          <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
            {context && (
              <span className="font-semibold text-primary">{context}</span>
            )}
            {item.language && (
              <span className="inline-flex items-center gap-1 text-muted-foreground">
                <Languages className="size-3.5" aria-hidden />
                {item.language}
              </span>
            )}
          </p>
        )}
        <h3 className="line-clamp-2 text-sm leading-snug font-semibold text-balance group-hover:text-primary sm:text-base">
          {item.title}
        </h3>
        {facts.length > 0 && (
          <FactList
            facts={facts}
            className="text-xs text-muted-foreground sm:text-[0.8125rem] max-sm:[&>li:nth-child(n+3)]:hidden"
          />
        )}
        {subjects.length > 0 && (
          <p className="hidden truncate text-xs text-muted-foreground sm:block">
            Covers {subjects.slice(0, 2).join(", ")}
            {subjects.length > 2 && ` and ${subjects.length - 2} more`}
          </p>
        )}
        <div className="mt-auto flex flex-wrap items-end justify-between gap-x-3 gap-y-1 border-t pt-3">
          <Price item={item} />
          {rating ? (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-foreground/80">
              <Star
                className="size-3.5 fill-current text-amber-600"
                aria-hidden
              />
              {rating.value}
              <span className="text-muted-foreground">({rating.count})</span>
            </span>
          ) : learners >= 10 ? (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-foreground/75">
              <Users className="size-3.5" aria-hidden />
              {learners.toLocaleString("en-IN")} enrolled
            </span>
          ) : null}
        </div>
      </div>
    </Link>
  )
}
