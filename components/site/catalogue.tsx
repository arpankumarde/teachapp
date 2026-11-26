"use client"

import { useMemo, useState } from "react"
import type { Item, Kind } from "@/lib/product"
import { cn } from "@/lib/utils"
import { ProductCard } from "./product"

export type Shelf = { kind: Kind; label: string; items: Item[] }

export function Catalogue({ shelves }: { shelves: Shelf[] }) {
  const [exam, setExam] = useState<string | null>(null)

  const exams = useMemo(() => {
    const counts = new Map<string, number>()
    for (const s of shelves)
      for (const i of s.items)
        if (i.examName)
          counts.set(i.examName, (counts.get(i.examName) ?? 0) + 1)
    return [...counts].sort((a, b) => b[1] - a[1])
  }, [shelves])

  const total = shelves.reduce((n, s) => n + s.items.length, 0)
  const visible = shelves
    .map((s) => ({
      ...s,
      items: exam ? s.items.filter((i) => i.examName === exam) : s.items,
    }))
    .filter((s) => s.items.length > 0)

  return (
    <div className="flex flex-col gap-14">
      {exams.length > 1 && (
        <div className="flex flex-col gap-3">
          <h2 id="exam-filter" className="text-base font-semibold">
            Which exam are you preparing for?
          </h2>
          <div
            role="group"
            aria-labelledby="exam-filter"
            className="flex flex-wrap gap-2"
          >
            <ExamChip
              label="All exams"
              count={total}
              active={exam === null}
              onClick={() => setExam(null)}
            />
            {exams.map(([name, count]) => (
              <ExamChip
                key={name}
                label={name}
                count={count}
                active={exam === name}
                onClick={() => setExam(exam === name ? null : name)}
              />
            ))}
          </div>
        </div>
      )}

      {visible.map((s) => (
        <section
          key={s.kind}
          aria-labelledby={`shelf-${s.kind}`}
          className="flex flex-col gap-5"
        >
          <div className="flex items-baseline gap-3 border-b pb-3">
            <h2
              id={`shelf-${s.kind}`}
              className="font-display text-2xl font-semibold sm:text-3xl"
            >
              {s.label}
            </h2>
            <span className="text-sm text-muted-foreground">
              {s.items.length} {s.items.length === 1 ? "product" : "products"}
            </span>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {s.items.map((item) => (
              <ProductCard key={item.id} item={item} kind={s.kind} />
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}

function ExamChip({
  label,
  count,
  active,
  onClick,
}: {
  label: string
  count: number
  active: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "inline-flex h-10 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/40",
        active
          ? "border-primary bg-primary text-primary-foreground"
          : "border-input bg-background text-foreground hover:border-primary/60 hover:bg-accent"
      )}
    >
      {label}
      <span
        className={cn(
          "text-xs tabular-nums",
          active ? "text-primary-foreground/85" : "text-muted-foreground"
        )}
      >
        {count}
      </span>
    </button>
  )
}
