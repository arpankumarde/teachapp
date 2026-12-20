import { cn } from "@/lib/utils"

// An option's letter in an answer-sheet bubble. It shades itself when the radio or
// checkbox in the same `group/option` label is checked, or when `filled` is set.
export function LetterBubble({
  letter,
  filled,
}: {
  letter: string
  filled?: boolean
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-full border-[1.5px] text-base leading-none font-bold transition-colors",
        filled
          ? "border-primary bg-primary text-primary-foreground"
          : "border-input bg-background group-has-data-checked/option:border-primary group-has-data-checked/option:bg-primary group-has-data-checked/option:text-primary-foreground"
      )}
    >
      {letter}
    </span>
  )
}
