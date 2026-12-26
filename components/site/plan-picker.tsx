"use client"

import { usePathname, useRouter } from "next/navigation"
import { useOptimistic, useTransition } from "react"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { lengthLabel, planPrice, type Plan } from "@/lib/plans"
import { rupees } from "@/lib/product"

const MAIN = "main"

// The picked plan lives in the address (?plan=), so the server prices the whole page for it
// and a teacher can share a link to one plan.
export function PlanPicker({
  plans,
  chosen,
}: {
  plans: Plan[]
  chosen: number | null
}) {
  const router = useRouter()
  const pathname = usePathname()
  const [pending, start] = useTransition()
  const [value, setValue] = useOptimistic(String(chosen ?? MAIN))

  const pick = (next: string) =>
    start(() => {
      setValue(next)
      router.replace(next === MAIN ? pathname : `${pathname}?plan=${next}`, {
        scroll: false,
      })
    })

  return (
    <div className="peer flex flex-col gap-2" aria-busy={pending}>
      <p id="plans-label" className="text-base font-semibold">
        Choose how long you need it
      </p>
      <RadioGroup
        value={value}
        onValueChange={(v) => pick(String(v))}
        aria-labelledby="plans-label"
        className="gap-2"
      >
        {plans.map((p) => {
          const price = planPrice(p)
          return (
            <Label
              key={p.id ?? MAIN}
              className="flex cursor-pointer items-center gap-3 rounded-lg border p-3 text-base leading-tight font-normal hover:border-input has-data-checked:border-primary has-data-checked:bg-accent"
            >
              <RadioGroupItem value={String(p.id ?? MAIN)} />
              <span className="font-semibold">{lengthLabel(p.months)}</span>
              <span className="ms-auto flex flex-wrap items-baseline justify-end gap-x-2">
                {price < p.price && (
                  <s className="text-sm text-muted-foreground">
                    {rupees(p.price)}
                  </s>
                )}
                <span className="font-bold tabular-nums">{rupees(price)}</span>
              </span>
            </Label>
          )
        })}
      </RadioGroup>
    </div>
  )
}
