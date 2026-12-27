import { cn } from "@/lib/utils"
import type { PageHeaderProps } from "@/components/site/page-header"
import { CONTAINER } from "@/components/site/shell"
import { TONES } from "@/components/site/tone"

export function ClassicPageHeader({
  title,
  tone,
  lede,
  compact = false,
  children,
}: PageHeaderProps) {
  if (compact)
    return (
      <header className={cn("bg-(--band)", TONES[tone].band)}>
        <div
          className={cn(
            CONTAINER,
            "py-3 sm:flex sm:flex-wrap sm:items-baseline sm:gap-x-4 sm:py-4"
          )}
        >
          <h1 className="text-2xl leading-tight font-bold tracking-[-0.02em] sm:text-[1.75rem]">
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
    )

  return (
    <header className={cn("bg-(--band)", TONES[tone].band)}>
      <div className={cn(CONTAINER, "py-7 sm:py-9")}>
        <h1 className="text-[clamp(2rem,5vw,3.25rem)] leading-[1.05] font-bold tracking-[-0.02em] text-balance">
          {title}
        </h1>
        {lede && (
          <p className="mt-3 max-w-2xl text-lg leading-normal text-pretty sm:text-xl">
            {lede}
          </p>
        )}
        {children}
      </div>
    </header>
  )
}
