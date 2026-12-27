import { Gift, Star, Users } from "lucide-react"
import Link from "next/link"
import { Cover, FactTable, Price } from "@/components/site/product"
import { TONES } from "@/components/site/tone"
import {
  factsOf,
  freeSampleOf,
  learnersOf,
  ratingOf,
  subjectsOf,
  type Item,
  type Kind,
} from "@/lib/product"
import { cn } from "@/lib/utils"

export function ClassicProductCard({ item, kind }: { item: Item; kind: Kind }) {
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
