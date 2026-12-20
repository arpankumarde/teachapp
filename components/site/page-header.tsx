import type { ReactNode } from "react"
import { CONTAINER } from "./shell"
import { cn } from "@/lib/utils"

export function PageHeader({
  title,
  icon,
  lede,
  meta,
  children,
  className,
}: {
  title: string
  icon?: ReactNode
  lede?: string | null
  meta?: string | null
  children?: ReactNode
  className?: string
}) {
  return (
    <header className={cn(CONTAINER, "pt-8 pb-6 sm:pt-10", className)}>
      <div className="flex items-center gap-3">
        {icon}
        <h1 className="text-[clamp(1.625rem,3.2vw,2.25rem)] leading-tight font-bold tracking-tight text-balance">
          {title}
        </h1>
      </div>
      {lede && (
        <p className="mt-2 max-w-2xl text-base leading-relaxed text-pretty text-foreground/80 sm:text-lg">
          {lede}
        </p>
      )}
      {meta && (
        <p className="mt-2 text-sm font-medium text-foreground/70">{meta}</p>
      )}
      {children}
    </header>
  )
}
