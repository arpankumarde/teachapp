import {
  ClipboardCheck,
  Gift,
  NotebookText,
  Package,
  PlayCircle,
  Timer,
  type LucideIcon,
} from "lucide-react"
import type { Kind } from "@/lib/product"
import { cn } from "@/lib/utils"

const ICONS: Record<Kind | "free", LucideIcon> = {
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
  kind: Kind | "free"
  className?: string
}) {
  const Icon = ICONS[kind]
  return <Icon className={cn("size-5 shrink-0", className)} aria-hidden />
}

export function SectionBadge({
  kind,
  className,
}: {
  kind: Kind | "free"
  className?: string
}) {
  return (
    <span
      className={cn(
        "flex size-9 shrink-0 items-center justify-center rounded-lg bg-tint text-primary",
        className
      )}
    >
      <SectionIcon kind={kind} className="size-[1.125rem]" />
    </span>
  )
}
