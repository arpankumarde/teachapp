import { cn } from "@/lib/utils"

// The answer-sheet bubble: hollow until something is chosen or done.
export function Bubble({
  filled,
  className,
}: {
  filled: boolean
  className?: string
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-block size-3.5 shrink-0 rounded-full border-[1.5px] transition-colors",
        filled ? "border-primary bg-primary" : "border-input bg-background",
        className
      )}
    />
  )
}
