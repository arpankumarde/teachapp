import type { ReactNode } from "react"
import { cn } from "@/lib/utils"
import { CONTAINER } from "./shell"
import { TONES, type Tone } from "./tone"

export function PageHeader({
  title,
  tone,
  lede,
  children,
}: {
  title: string
  tone: Tone
  lede?: string | null
  children?: ReactNode
}) {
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
