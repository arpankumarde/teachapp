import Link from "next/link"
import { imageOf } from "@/components/site/product"
import { SectionIcon } from "@/components/site/section-icon"
import type { Tone } from "@/components/site/tone"
import { buttonVariants } from "@/components/ui/button"
import {
  effectivePrice,
  KIND_NOUN,
  listPrice,
  rupees,
  savingPercent,
  type Item,
  type Kind,
} from "@/lib/product"
import { cn } from "@/lib/utils"
import { Facts, Popularity } from "./product-card"
import { PALETTE } from "./tones"

type Props = { item: Item; kind: Kind; tone: Tone }

const BLOCK =
  "group h-full bg-(--tone) outline-none focus-visible:ring-3 focus-visible:ring-(--tone-edge)"

function Cover({
  item,
  kind,
  className,
}: Omit<Props, "tone"> & { className?: string }) {
  const image = imageOf(item)
  if (image)
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={image}
        alt=""
        className={cn("aspect-video object-cover", className)}
      />
    )
  return (
    <span
      className={cn(
        "flex aspect-video items-center justify-center bg-card text-(--tone-ink)",
        className
      )}
    >
      <SectionIcon kind={kind} className="size-8" />
    </span>
  )
}

function Price({ item, large }: { item: Item; large?: boolean }) {
  const saving = savingPercent(item)
  return (
    <span className="flex flex-wrap items-baseline gap-x-2 gap-y-1.5">
      <span
        className={cn(
          "font-heading leading-none font-bold tabular-nums",
          large ? "text-3xl" : "text-xl"
        )}
      >
        {rupees(effectivePrice(item))}
      </span>
      {saving > 0 && (
        <span className="text-sm leading-none whitespace-nowrap text-(--tone-ink)">
          <s>{rupees(listPrice(item))}</s>{" "}
          <span className="font-semibold">{saving}% off</span>
        </span>
      )}
    </span>
  )
}

// The one product given the most room, beside the store's name.
export function LeadBlock({ item, kind, tone }: Props) {
  return (
    <Link
      href={`/${kind}/${item.slug}`}
      className={cn(
        BLOCK,
        "flex flex-col gap-5 rounded-[1.75rem] p-4 sm:rounded-[2rem] sm:p-6",
        PALETTE[tone]
      )}
    >
      <Cover item={item} kind={kind} className="w-full rounded-2xl" />
      <span className="flex flex-1 flex-col gap-1.5 px-1">
        <span className="flex items-center justify-between gap-3 text-sm font-semibold text-(--tone-ink)">
          <span className="first-letter:uppercase">{KIND_NOUN[kind]}</span>
          <Popularity item={item} />
        </span>
        <span className="line-clamp-3 font-heading text-xl leading-snug font-bold tracking-[-0.015em] sm:text-2xl">
          {item.title}
        </span>
        <span className="mt-1.5 block [&_ul]:text-[0.9375rem] [&_ul]:text-foreground">
          <Facts item={item} max={4} />
        </span>
      </span>
      <span className="flex flex-wrap items-center justify-between gap-4 px-1 pb-1">
        <Price item={item} large />
        <span
          className={cn(
            buttonVariants({ size: "lg" }),
            "h-11 px-5 group-hover:bg-primary-hover"
          )}
        >
          View {KIND_NOUN[kind]}
        </span>
      </span>
    </Link>
  )
}

export function SideBlock({ item, kind, tone }: Props) {
  return (
    <Link
      href={`/${kind}/${item.slug}`}
      className={cn(
        BLOCK,
        "flex flex-row-reverse items-stretch justify-between gap-4 rounded-3xl p-4 sm:max-lg:flex-col sm:max-lg:justify-start lg:p-5",
        PALETTE[tone]
      )}
    >
      <Cover
        item={item}
        kind={kind}
        className="w-36 shrink-0 self-center rounded-xl sm:max-lg:w-full"
      />
      <span className="flex min-w-0 flex-1 flex-col justify-between gap-3">
        <span>
          <span className="block text-[0.8125rem] font-semibold text-(--tone-ink) first-letter:uppercase">
            {KIND_NOUN[kind]}
          </span>
          <span className="mt-1 line-clamp-4 leading-snug font-semibold group-hover:underline">
            {item.title}
          </span>
        </span>
        <Price item={item} />
      </span>
    </Link>
  )
}
