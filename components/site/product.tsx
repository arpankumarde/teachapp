import Link from "next/link"
import {
  effectivePrice,
  factsOf,
  KIND_NOUN,
  listPrice,
  ratingOf,
  rupees,
  savingPercent,
  type Item,
  type Kind,
} from "@/lib/product"
import { cn } from "@/lib/utils"

export function imageOf(item: Item) {
  return item.thumbnailImageUrl || item.thumbnailUrl || null
}

// Items without artwork get a printed-booklet cover built from their own details.
export function Cover({
  item,
  kind,
  className,
}: {
  item: Item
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
        <div className="absolute inset-y-4 right-6 left-10 flex flex-col gap-2 rounded-sm bg-background px-4 py-3 shadow-[-6px_0_0_0_var(--accent)]">
          <span className="text-xs font-semibold text-primary capitalize">
            {item.category || KIND_NOUN[kind]}
          </span>
          <span className="line-clamp-3 font-display text-lg leading-snug font-semibold text-foreground">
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
          size === "lg" ? "text-3xl" : "text-xl",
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

export function ProductCard({ item, kind }: { item: Item; kind: Kind }) {
  const facts = factsOf(item)
    .filter((f) => f.label !== "Language" && f.label !== "Files")
    .slice(0, 2)
  const rating = ratingOf(item)

  return (
    <Link
      href={`/${kind}/${item.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border bg-card transition-colors outline-none hover:border-primary/50 focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-ring/30"
    >
      <Cover item={item} kind={kind} />
      <div className="flex flex-1 flex-col gap-2 p-4">
        {item.examName && (
          <p className="text-sm font-medium text-primary">{item.examName}</p>
        )}
        <h3 className="line-clamp-2 text-[1.0625rem] leading-snug font-semibold text-balance group-hover:underline group-hover:decoration-primary/40 group-hover:underline-offset-4">
          {item.title}
        </h3>
        {(facts.length > 0 || rating) && (
          <p className="text-sm text-muted-foreground">
            {facts.map((f) => f.value).join(", ")}
            {rating && (
              <>
                {facts.length > 0 && <br />}
                Rated {rating.value} by {rating.count}
                {rating.count === 1 ? " student" : " students"}
              </>
            )}
          </p>
        )}
        <div className="mt-auto pt-3">
          <Price item={item} />
        </div>
      </div>
    </Link>
  )
}
