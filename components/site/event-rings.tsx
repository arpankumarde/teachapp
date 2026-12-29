import { cn } from "@/lib/utils"

// The circles behind an event's title, on the popup and on its page. Decoration only.
export function EventRings({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 200 200"
      aria-hidden
      className={cn("pointer-events-none absolute text-event-muted", className)}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
    >
      {[28, 48, 68, 88].map((r) => (
        <circle key={r} cx="100" cy="100" r={r} />
      ))}
    </svg>
  )
}
