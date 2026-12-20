import type { Kind } from "@/lib/product"

// Each product type has its own paper colour, used wherever that type appears.
// Pages without a type of their own use the test series rose.
export type Tone = Kind | "free"

type ToneClasses = {
  // Sets --band, which the full-bleed utility paints edge to edge.
  band: string
  paper: string
  ink: string
}

export const TONES: Record<Tone, ToneClasses> = {
  test: {
    band: "[--band:var(--paper-test)]",
    paper: "bg-paper-test",
    ink: "text-paper-test-ink",
  },
  course: {
    band: "[--band:var(--paper-course)]",
    paper: "bg-paper-course",
    ink: "text-paper-course-ink",
  },
  live: {
    band: "[--band:var(--paper-live)]",
    paper: "bg-paper-live",
    ink: "text-paper-live-ink",
  },
  notes: {
    band: "[--band:var(--paper-notes)]",
    paper: "bg-paper-notes",
    ink: "text-paper-notes-ink",
  },
  bundle: {
    band: "[--band:var(--paper-bundle)]",
    paper: "bg-paper-bundle",
    ink: "text-paper-bundle-ink",
  },
  free: {
    band: "[--band:var(--paper-free)]",
    paper: "bg-paper-free",
    ink: "text-paper-free-ink",
  },
}
