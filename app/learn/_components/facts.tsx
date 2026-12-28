import { TONES, type Tone } from "@/components/site/tone"
import { cn } from "@/lib/utils"

export type FactRow = { label: string; value: React.ReactNode }

// Label and value pairs on the paper colour of the product type they describe.
export function FactGrid({
  rows,
  tone,
  className,
}: {
  rows: (FactRow | false | null | undefined)[]
  tone: Tone
  className?: string
}) {
  return (
    <dl
      className={cn(
        "grid grid-cols-2 gap-x-6 gap-y-4 rounded-lg p-4 sm:grid-cols-3 sm:p-5",
        TONES[tone].paper,
        className
      )}
    >
      {rows.map(
        (r) =>
          r && (
            <div key={r.label} className="min-w-0">
              <dt className={cn("text-sm font-medium", TONES[tone].ink)}>
                {r.label}
              </dt>
              <dd className="text-base leading-snug font-semibold break-words sm:text-lg">
                {r.value}
              </dd>
            </div>
          )
      )}
    </dl>
  )
}
