import {
  effectivePrice,
  type Fact,
  KIND_NOUN,
  listPrice,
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
