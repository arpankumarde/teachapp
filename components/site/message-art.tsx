// A question and its reply by post, in the store's own colours.
export function MessageArt({ className }: { className?: string }) {
  return (
    <svg
      viewBox="8 0 192 136"
      aria-hidden
      className={className}
      fill="none"
      stroke="var(--foreground)"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="10" y="48" width="122" height="80" rx="10" fill="var(--card)" />
      <path d="M13 54l50 39a13 13 0 0 0 16 0l50-39" />
      <path d="M14 123l36-32M128 123L92 91" strokeWidth="2.25" />
      <path
        d="M112 8h78a8 8 0 0 1 8 8v36a8 8 0 0 1-8 8h-46l-16 13V60h-16a8 8 0 0 1-8-8V16a8 8 0 0 1 8-8z"
        fill="var(--primary-fill)"
      />
      <path
        d="M120 27h62M120 41h40"
        stroke="var(--primary-foreground)"
        strokeWidth="2.5"
      />
    </svg>
  )
}
