"use client"

import { BookOpen, GraduationCap, Languages } from "lucide-react"
import { useState } from "react"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"

const ICONS = {
  exam: GraduationCap,
  subject: BookOpen,
  language: Languages,
}

export type HeroFilter = {
  // Also the name it is sent to /shop under.
  name: keyof typeof ICONS
  all: string
  options: string[]
}

// One dropdown of the hero's search form. The select submits its own value.
export function HeroSelect({ name, all, options }: HeroFilter) {
  const [value, setValue] = useState("")
  const Icon = ICONS[name]
  const items = [
    { value: "", label: all },
    ...options.map((v) => ({ value: v, label: v })),
  ]
  return (
    <Select
      name={name}
      items={items}
      value={value}
      onValueChange={(v) => setValue(v ?? "")}
      modal={false}
    >
      <SelectTrigger
        aria-label={all}
        className={cn(
          "h-11! w-full min-w-0 gap-2 rounded-xl border-transparent bg-muted px-3 font-semibold hover:bg-secondary data-popup-open:border-ring data-popup-open:ring-3 data-popup-open:ring-ring/30 [&>svg:last-child]:transition-transform data-popup-open:[&>svg:last-child]:rotate-180",
          value && "border-primary bg-accent text-accent-foreground"
        )}
      >
        <Icon className={cn(!value && "text-paper-test-ink")} aria-hidden />
        <SelectValue className="block! min-w-0 truncate" />
      </SelectTrigger>
      <SelectContent
        alignItemWithTrigger={false}
        align="start"
        sideOffset={8}
        className="max-h-[min(16rem,var(--available-height))] w-max min-w-[max(14rem,var(--anchor-width))] max-w-(--available-width) [scrollbar-width:none] rounded-2xl border p-1.5 ring-0 [&::-webkit-scrollbar]:hidden"
      >
        {items.map((item) => (
          <SelectItem
            key={item.value}
            value={item.value}
            className="min-h-10 cursor-pointer rounded-xl data-highlighted:bg-secondary data-highlighted:text-foreground data-selected:bg-accent data-selected:text-accent-foreground [&>div]:min-w-0 [&>div]:shrink [&>div]:whitespace-normal"
          >
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
