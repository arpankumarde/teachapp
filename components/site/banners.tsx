"use client"

import { ChevronLeft, ChevronRight } from "lucide-react"
import Link from "next/link"
import { useEffect, useState } from "react"
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  type CarouselApi,
} from "@/components/ui/carousel"
import { cn } from "@/lib/utils"

export type Slide = { imageUrl: string; href: string | null; alt: string }

const AUTOPLAY_MS = 5000

// Teacher banners are wide (3:1) and show one at a time. Without them the store
// falls back to product artwork (16:9), two at a time on wider screens.
export function Banners({
  slides,
  variant,
}: {
  slides: Slide[]
  variant: "banner" | "artwork"
}) {
  const [api, setApi] = useState<CarouselApi>()
  const [current, setCurrent] = useState(0)
  const [count, setCount] = useState(0)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    if (!api) return
    const sync = () => {
      setCurrent(api.selectedScrollSnap())
      setCount(api.scrollSnapList().length)
    }
    sync()
    api.on("select", sync)
    api.on("reInit", sync)
    return () => {
      api.off("select", sync)
      api.off("reInit", sync)
    }
  }, [api])

  useEffect(() => {
    if (!api || paused || count < 2) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const timer = window.setInterval(() => {
      if (api.canScrollNext()) api.scrollNext()
      else api.scrollTo(0)
    }, AUTOPLAY_MS)
    return () => window.clearInterval(timer)
  }, [api, paused, count])

  if (!slides.length) return null
  const wide = variant === "banner"

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Highlights"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      className="relative"
    >
      <Carousel setApi={setApi} opts={{ align: "start", loop: false }}>
        <CarouselContent className="-ml-4">
          {slides.map((slide, i) => {
            const image = (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={slide.imageUrl}
                alt={slide.alt}
                loading={i === 0 ? "eager" : "lazy"}
                className="size-full object-cover"
              />
            )
            return (
              <CarouselItem
                key={`${slide.imageUrl}-${i}`}
                aria-roledescription="slide"
                aria-label={`${i + 1} of ${slides.length}`}
                className={cn("pl-4", !wide && "sm:basis-1/2")}
              >
                <div
                  className={cn(
                    "overflow-hidden rounded-2xl border bg-tint",
                    wide ? "aspect-[3/1] max-sm:aspect-[2/1]" : "aspect-video"
                  )}
                >
                  {slide.href ? (
                    <Link
                      href={slide.href}
                      className="block size-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
                    >
                      {image}
                    </Link>
                  ) : (
                    image
                  )}
                </div>
              </CarouselItem>
            )
          })}
        </CarouselContent>
      </Carousel>

      {count > 1 && (
        <div className="mt-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-1.5">
            {Array.from({ length: count }, (_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Go to slide ${i + 1}`}
                aria-current={i === current ? "true" : undefined}
                onClick={() => api?.scrollTo(i)}
                className={cn(
                  "h-2 rounded-full transition-[width,background-color] outline-none focus-visible:ring-3 focus-visible:ring-ring/40",
                  i === current
                    ? "w-6 bg-primary"
                    : "w-2 bg-foreground/25 hover:bg-foreground/45"
                )}
              />
            ))}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              aria-label="Previous slide"
              onClick={() => api?.scrollPrev()}
              disabled={current === 0}
              className="inline-flex size-10 items-center justify-center rounded-full border bg-background outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/40 disabled:opacity-40"
            >
              <ChevronLeft className="size-5" aria-hidden />
            </button>
            <button
              type="button"
              aria-label="Next slide"
              onClick={() => api?.scrollNext()}
              disabled={current >= count - 1}
              className="inline-flex size-10 items-center justify-center rounded-full border bg-background outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/40 disabled:opacity-40"
            >
              <ChevronRight className="size-5" aria-hidden />
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
