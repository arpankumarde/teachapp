import type { Tone } from "@/components/site/tone"

// Sets --tone, --tone-ink, --tone-edge and --tone-pop on an element, so what is
// inside can be coloured without knowing which product type it is for.
export const PALETTE: Record<Tone, string> = {
  test: "[--tone:var(--paper-test)] [--tone-ink:var(--paper-test-ink)] [--tone-edge:var(--paper-test-edge)] [--tone-pop:var(--paper-test-pop)]",
  course:
    "[--tone:var(--paper-course)] [--tone-ink:var(--paper-course-ink)] [--tone-edge:var(--paper-course-edge)] [--tone-pop:var(--paper-course-pop)]",
  live: "[--tone:var(--paper-live)] [--tone-ink:var(--paper-live-ink)] [--tone-edge:var(--paper-live-edge)] [--tone-pop:var(--paper-live-pop)]",
  notes:
    "[--tone:var(--paper-notes)] [--tone-ink:var(--paper-notes-ink)] [--tone-edge:var(--paper-notes-edge)] [--tone-pop:var(--paper-notes-pop)]",
  bundle:
    "[--tone:var(--paper-bundle)] [--tone-ink:var(--paper-bundle-ink)] [--tone-edge:var(--paper-bundle-edge)] [--tone-pop:var(--paper-bundle-pop)]",
  free: "[--tone:var(--paper-free)] [--tone-ink:var(--paper-free-ink)] [--tone-edge:var(--paper-free-edge)] [--tone-pop:var(--paper-free-pop)]",
}

const CYCLE: Tone[] = ["test", "notes", "bundle", "course", "live", "free"]

// Neighbours in a row get different colours.
export function cycleTone(n: number) {
  return PALETTE[CYCLE[n % CYCLE.length]]
}
