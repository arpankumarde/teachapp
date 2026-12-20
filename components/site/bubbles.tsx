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

const MAX_BUBBLES = 18

// One bubble per test, shaded as tests are finished. Null when a row would be too long to read.
export function ProgressBubbles({
  done,
  total,
  label,
}: {
  done: number
  total: number
  label: string
}) {
  if (total < 1 || total > MAX_BUBBLES) return null
  return (
    <span
      role="img"
      aria-label={label}
      className="flex flex-wrap items-center gap-1"
    >
      {Array.from({ length: total }, (_, i) => (
        <Bubble key={i} filled={i < done} className="size-3" />
      ))}
    </span>
  )
}

export function fitsBubbles(total: number) {
  return total >= 1 && total <= MAX_BUBBLES
}
