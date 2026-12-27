import type { PageHeaderProps } from "@/components/site/page-header"
import { CONTAINER } from "@/components/site/shell"
import { cn } from "@/lib/utils"
import { Blobs, KindArt, Squiggle } from "./art"
import { PALETTE } from "./tones"

export function PlayfulPageHeader({
  title,
  tone,
  lede,
  compact = false,
  children,
}: PageHeaderProps) {
  if (compact)
    return (
      <div className={cn(CONTAINER, "pt-3 sm:pt-4")}>
        <header
          className={cn(
            "flex items-center gap-3 rounded-2xl border border-(--tone-edge)/40 bg-(--tone) px-4 py-2.5 sm:px-5",
            PALETTE[tone]
          )}
        >
          <KindArt kind={tone} className="w-12 shrink-0 sm:w-14" />
          <div className="min-w-0 sm:flex sm:flex-wrap sm:items-baseline sm:gap-x-4">
            <h1 className="text-lg leading-tight font-extrabold tracking-[-0.02em] wrap-anywhere sm:text-2xl">
              {title}
            </h1>
            {lede && (
              <p className="text-sm leading-snug text-pretty sm:text-base">
                {lede}
              </p>
            )}
            {children}
          </div>
        </header>
      </div>
    )

  return (
    <div className={cn(CONTAINER, "pt-3 sm:pt-6")}>
      <header
        className={cn(
          "relative isolate overflow-hidden rounded-3xl border border-(--tone-edge)/40 bg-(--tone)",
          PALETTE[tone]
        )}
      >
        <Blobs />
        <div className="relative flex items-center gap-8 px-5 py-5 sm:px-9 sm:py-9">
          <div className="min-w-0 flex-1">
            <h1 className="text-[clamp(1.5rem,4.4vw,2.75rem)] leading-[1.12] font-extrabold tracking-[-0.02em] text-balance wrap-anywhere">
              {title}
            </h1>
            <Squiggle className="mt-2" />
            {lede && (
              <p className="mt-2 max-w-2xl text-[0.9375rem] leading-relaxed text-pretty sm:mt-3 sm:text-lg">
                {lede}
              </p>
            )}
            {children}
          </div>
          <KindArt kind={tone} className="hidden w-40 shrink-0 md:block" />
        </div>
      </header>
    </div>
  )
}
