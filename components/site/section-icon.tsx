import {
  ClipboardCheck,
  Gift,
  NotebookText,
  Package,
  PlayCircle,
  Timer,
  type LucideIcon,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { TONES, type Tone } from "./tone"

const ICONS: Record<Tone, LucideIcon> = {
  course: PlayCircle,
  test: ClipboardCheck,
  live: Timer,
  notes: NotebookText,
  bundle: Package,
  free: Gift,
}

export function SectionIcon({
  kind,
  className,
}: {
  kind: Tone
  className?: string
}) {
  const Icon = ICONS[kind]
  return <Icon className={cn("size-5 shrink-0", className)} aria-hidden />
}

export function SectionBadge({
  kind,
  className,
}: {
  kind: Tone
  className?: string
}) {
  return (
    <span
      className={cn(
        "flex size-9 shrink-0 items-center justify-center rounded-lg",
        TONES[kind].paper,
        TONES[kind].ink,
        className
      )}
    >
      <SectionIcon kind={kind} />
    </span>
  )
}
