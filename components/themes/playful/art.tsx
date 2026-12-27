import type { Tone } from "@/components/site/tone"
import { cn } from "@/lib/utils"

// Drawings for the playful theme. All decorative, so hidden from screen readers.

const INK = "#212736"

export function Squiggle({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 110 8"
      preserveAspectRatio="none"
      aria-hidden
      className={cn("h-2 w-28", className)}
    >
      <path
        d="M2 5c18-4 34-3 52-1s34 2 54-1"
        fill="none"
        stroke="#e8703a"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function Wave({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 8" aria-hidden className={cn("h-2 w-10", className)}>
      <path
        d="M2 5c3-4 6-4 9 0s6 4 9 0 6-4 9 0 6 4 9 0"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  )
}

const line = {
  stroke: INK,
  strokeWidth: 2.5,
  strokeLinejoin: "round" as const,
  strokeLinecap: "round" as const,
}

function Drawing({ kind }: { kind: Tone }) {
  switch (kind) {
    case "test":
      return (
        <>
          <rect
            x="24"
            y="16"
            width="58"
            height="76"
            rx="8"
            fill="#c0aeea"
            {...line}
          />
          <rect
            x="32"
            y="26"
            width="42"
            height="58"
            rx="3"
            fill="#fff"
            {...line}
          />
          <rect
            x="41"
            y="9"
            width="24"
            height="14"
            rx="5"
            fill="#fdba91"
            {...line}
          />
          <path
            d="m38 40 4 4 6-7M38 55l4 4 6-7M38 70l4 4 6-7"
            fill="none"
            {...line}
            stroke="#327b60"
          />
          <path d="M55 42h13M55 57h13M55 72h9" {...line} />
          <path d="m84 80 4-14 20-26 9 7-20 26z" fill="#f3d06d" {...line} />
          <path d="m84 80 4-14 9 7z" fill="#fff" {...line} />
        </>
      )
    case "course":
      return (
        <>
          <rect
            x="12"
            y="14"
            width="96"
            height="62"
            rx="9"
            fill="#96c5ee"
            {...line}
          />
          <rect
            x="21"
            y="23"
            width="78"
            height="44"
            rx="4"
            fill="#fff"
            {...line}
          />
          <path d="M52 34v22l19-11z" fill="#ff9d6c" {...line} />
          <path d="M50 76v12M70 76v12M36 90h48" fill="none" {...line} />
        </>
      )
    case "live":
      return (
        <>
          <path
            d="m30 20-14 13M90 20l14 13M36 82l-8 10M84 82l8 10"
            fill="none"
            {...line}
          />
          <circle cx="60" cy="54" r="36" fill="#f3aabd" {...line} />
          <circle cx="60" cy="54" r="26" fill="#fff" {...line} />
          <path d="M60 38v17l11 7" fill="none" {...line} />
          <path d="M54 10h12v8H54z" fill="#f3d06d" {...line} />
        </>
      )
    case "notes":
      return (
        <>
          <rect
            x="30"
            y="12"
            width="62"
            height="78"
            rx="7"
            fill="#93d3b9"
            {...line}
          />
          <path d="M42 12v78" {...line} />
          <rect
            x="52"
            y="24"
            width="30"
            height="18"
            rx="3"
            fill="#fff"
            {...line}
          />
          <path d="M53 56h28M53 66h28M53 76h18" {...line} />
          <path d="M24 26h12M24 42h12M24 58h12M24 74h12" {...line} />
          <path d="M76 6v20l6-5 6 5V6z" fill="#ff9d6c" {...line} />
        </>
      )
    case "bundle":
      return (
        <>
          <rect
            x="18"
            y="70"
            width="84"
            height="20"
            rx="4"
            fill="#f9b48c"
            {...line}
          />
          <rect
            x="26"
            y="50"
            width="70"
            height="20"
            rx="4"
            fill="#93d3b9"
            {...line}
          />
          <rect
            x="20"
            y="30"
            width="78"
            height="20"
            rx="4"
            fill="#c0aeea"
            {...line}
          />
          <path d="M54 30h12v60H54z" fill="#fff" {...line} />
          <path
            d="M60 30C44 30 38 12 48 10s12 20 12 20 2-22 12-20 4 20-12 20z"
            fill="#ff9d6c"
            {...line}
          />
        </>
      )
    case "free":
      return (
        <>
          <rect
            x="24"
            y="46"
            width="72"
            height="44"
            rx="4"
            fill="#f3d06d"
            {...line}
          />
          <rect
            x="18"
            y="32"
            width="84"
            height="16"
            rx="4"
            fill="#fdefc6"
            {...line}
          />
          <path d="M53 32h14v58H53z" fill="#ff9d6c" {...line} />
          <path
            d="M60 32C40 32 34 12 46 9s14 23 14 23 2-26 14-23 6 23-14 23z"
            fill="#ff9d6c"
            {...line}
          />
        </>
      )
  }
}

// One drawing per product type.
export function KindArt({
  kind,
  className,
}: {
  kind: Tone
  className?: string
}) {
  return (
    <svg viewBox="0 0 120 100" aria-hidden className={className}>
      <Drawing kind={kind} />
    </svg>
  )
}

// The soft corner shapes on panels. The parent clips them.
export function Blobs() {
  return (
    <>
      <span
        aria-hidden
        className="absolute -top-10 -left-10 h-24 w-36 rounded-[50%] bg-(--tone-pop) opacity-35"
      />
      <span
        aria-hidden
        className="absolute -top-16 -right-12 size-44 rounded-[46%_54%_60%_40%] bg-(--tone-pop) opacity-35 sm:size-56"
      />
    </>
  )
}
