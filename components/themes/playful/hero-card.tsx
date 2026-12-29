import Link from "next/link"
import { imageOf } from "@/components/site/product"
import type { Tone } from "@/components/site/tone"
import { buttonVariants } from "@/components/ui/button"
import {
  effectivePrice,
  factsOf,
  KIND_NOUN,
  listPrice,
  OTHER_EXAMS,
  rupees,
  savingPercent,
  type Item,
  type Kind,
} from "@/lib/product"
import { cn } from "@/lib/utils"
import { KindArt } from "./art"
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
  return <Poster item={item} kind={kind} className={className} />
}

// Stands in for missing artwork: the exam set large, as teachers' own artwork does.
// Everything is sized from the poster's width, so it reads the same at any size.
function Poster({
  item,
  kind,
  className,
}: Omit<Props, "tone"> & { className?: string }) {
  const exam = item.examName !== OTHER_EXAMS ? item.examName : null
  const name = exam || item.category || KIND_NOUN[kind]
  const fact = factsOf(item).find((f) => f.label !== "Language")
  return (
    <span
      aria-hidden
      className={cn(
        "@container flex aspect-video overflow-hidden border border-(--tone-edge)/50 bg-card",
        className
      )}
    >
      <span className="flex w-full items-center gap-[3cqi] ps-[8cqi] pe-[4cqi]">
        <span className="flex min-w-0 flex-1 flex-col items-start gap-[4cqi]">
          <span className="line-clamp-3 font-heading text-[length:11cqi] leading-[1.1] font-extrabold tracking-[-0.02em] text-foreground">
            {name}
          </span>
          {fact && (
            <span className="rounded-full bg-(--tone) px-[4cqi] py-[1cqi] text-[length:7cqi] leading-snug font-bold whitespace-nowrap text-(--tone-ink)">
              {fact.value}
            </span>
          )}
        </span>
        <KindArt kind={kind} className="w-[32cqi] shrink-0" />
      </span>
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
          large ? "text-2xl sm:text-3xl" : "text-lg sm:text-xl"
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
        "flex flex-col gap-3 rounded-3xl p-3.5 sm:rounded-[2rem] sm:p-5",
        PALETTE[tone]
      )}
    >
      <Cover
        item={item}
        kind={kind}
        className="w-full rounded-2xl lg:aspect-[2/1] lg:bg-card lg:object-contain"
      />
      <span className="flex flex-1 flex-col gap-1.5 px-1">
        <span className="flex items-center justify-between gap-3 text-[0.8125rem] font-semibold text-(--tone-ink) sm:text-sm">
          <span className="first-letter:uppercase">{KIND_NOUN[kind]}</span>
          <Popularity item={item} />
        </span>
        <span className="line-clamp-3 font-heading text-[1.0625rem] leading-snug font-bold tracking-[-0.015em] sm:text-xl">
          {item.title}
        </span>
        <span className="mt-0.5 block sm:mt-1.5 [&_ul]:text-foreground sm:[&_ul]:text-[0.9375rem]">
          <Facts item={item} max={4} />
        </span>
      </span>
      <span className="flex items-center justify-between gap-3 px-1 pb-1 sm:flex-wrap sm:gap-4">
        <Price item={item} large />
        <span
          className={cn(
            buttonVariants({ size: "lg" }),
            "px-4 group-hover:bg-primary-hover sm:h-11 sm:px-5"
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
        "flex flex-row-reverse items-stretch justify-between gap-3 rounded-[1.25rem] p-3.5 sm:gap-4 sm:rounded-3xl sm:p-4 sm:max-lg:flex-col sm:max-lg:justify-start lg:p-5",
        PALETTE[tone]
      )}
    >
      <Cover
        item={item}
        kind={kind}
        className="w-28 shrink-0 self-center rounded-xl sm:max-lg:w-full lg:w-36"
      />
      <span className="flex min-w-0 flex-1 flex-col justify-between gap-2 sm:gap-3">
        <span>
          <span className="block text-xs font-semibold text-(--tone-ink) first-letter:uppercase sm:text-[0.8125rem]">
            {KIND_NOUN[kind]}
          </span>
          <span className="mt-0.5 line-clamp-3 text-[0.9375rem] leading-snug font-semibold group-hover:underline sm:mt-1 sm:line-clamp-4 sm:text-base">
            {item.title}
          </span>
        </span>
        <Price item={item} />
      </span>
    </Link>
  )
}
