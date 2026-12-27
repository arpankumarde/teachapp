"use client"

import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react"
import Link from "next/link"
import { useEffect, useState, type ReactNode } from "react"
import { ProductCard } from "@/components/site/product-card"
import { buttonVariants } from "@/components/ui/button"
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  type CarouselApi,
} from "@/components/ui/carousel"
import type { Item, Kind } from "@/lib/product"
import { cn } from "@/lib/utils"

const ARROW =
  "flex size-8 items-center sm:size-9 justify-center rounded-full border border-(--tone-edge) bg-(--tone) text-(--tone-ink) outline-none hover:bg-(--tone-pop) focus-visible:ring-3 focus-visible:ring-ring/40 disabled:border-dashed disabled:bg-transparent disabled:opacity-50"

// A row of products that slides sideways, under a heading.
export function Rail({
  heading,
  products,
  more,
  label,
}: {
  heading?: ReactNode
  products: { item: Item; kind: Kind }[]
  more: { href: string; label: string } | null
  label: string
}) {
  const [api, setApi] = useState<CarouselApi>()
  const [edges, setEdges] = useState({ prev: false, next: false })

  useEffect(() => {
    if (!api) return
    const sync = () =>
      setEdges({ prev: api.canScrollPrev(), next: api.canScrollNext() })
    sync()
    api.on("select", sync)
    api.on("reInit", sync)
    return () => {
      api.off("select", sync)
      api.off("reInit", sync)
    }
  }, [api])

  return (
    <div className="flex flex-col gap-3 sm:gap-4">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <div className="min-w-0">{heading}</div>
        <div className="ms-auto flex items-center gap-2">
          {(edges.prev || edges.next) && (
            <>
              <button
                type="button"
                aria-label={`Previous ${label}`}
                disabled={!edges.prev}
                onClick={() => api?.scrollPrev()}
                className={ARROW}
              >
                <ChevronLeft className="size-5" aria-hidden />
              </button>
              <button
                type="button"
                aria-label={`More ${label}`}
                disabled={!edges.next}
                onClick={() => api?.scrollNext()}
                className={ARROW}
              >
                <ChevronRight className="size-5" aria-hidden />
              </button>
            </>
          )}
          {more && (
            <Link
              href={more.href}
              className={cn(buttonVariants(), "ms-1 max-sm:h-8")}
            >
              {more.label}
              <ArrowRight aria-hidden />
            </Link>
          )}
        </div>
      </div>
      <Carousel
        setApi={setApi}
        opts={{ align: "start", slidesToScroll: "auto" }}
        aria-label={label}
      >
        <CarouselContent className="-ml-3 pt-1 pb-3 sm:-ml-4">
          {products.map(({ item, kind }, n) => (
            <CarouselItem
              key={`${kind}-${item.id}`}
              className="basis-[78%] pl-3 min-[30rem]:basis-1/2 sm:pl-4 md:basis-1/3 lg:basis-1/4"
            >
              <ProductCard item={item} kind={kind} n={n} />
            </CarouselItem>
          ))}
        </CarouselContent>
      </Carousel>
    </div>
  )
}
