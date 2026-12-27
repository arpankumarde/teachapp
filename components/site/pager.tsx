import { ChevronLeft, ChevronRight } from "lucide-react"
import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

// Longer runs keep the first, the last and the pages around this one.
const ALL_SHOWN = 7

function pageList(page: number, pages: number) {
  const all = Array.from({ length: pages }, (_, n) => n + 1)
  if (pages <= ALL_SHOWN) return all
  return all.filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1)
}

// Real links, so pages open in a new tab and search engines can follow them.
export function Pager({
  page,
  pages,
  hrefOf,
  onPage,
}: {
  page: number
  pages: number
  hrefOf: (page: number) => string
  onPage: (page: number) => void
}) {
  const shown = pageList(page, pages)

  function link(to: number) {
    return {
      href: hrefOf(to),
      prefetch: false,
      onNavigate: (e: { preventDefault: () => void }) => {
        e.preventDefault()
        onPage(to)
      },
    }
  }

  const step = cn(buttonVariants({ variant: "outline" }), "h-11 px-4")
  const off = "pointer-events-none opacity-40"

  return (
    <nav
      aria-label="Product pages"
      className="mt-4 flex items-center justify-center gap-2 max-sm:justify-between"
    >
      {page > 1 ? (
        <Link {...link(page - 1)} rel="prev" className={step}>
          <ChevronLeft aria-hidden />
          Previous
        </Link>
      ) : (
        <span aria-hidden className={cn(step, off)}>
          <ChevronLeft />
          Previous
        </span>
      )}

      <span className="text-sm text-muted-foreground tabular-nums sm:hidden">
        Page {page} of {pages}
      </span>
      <ul className="flex items-center gap-2 max-sm:hidden">
        {shown.map((n, at) => (
          <li key={n} className="flex items-center gap-2">
            {at > 0 && n - shown[at - 1] > 1 && (
              <span aria-hidden className="px-1 text-muted-foreground">
                …
              </span>
            )}
            <Link
              {...link(n)}
              aria-label={`Page ${n}`}
              aria-current={n === page ? "page" : undefined}
              className={cn(
                buttonVariants({ variant: "ghost" }),
                "h-11 min-w-11 tabular-nums",
                n === page &&
                  "border-primary bg-accent text-accent-foreground hover:bg-accent hover:text-accent-foreground"
              )}
            >
              {n}
            </Link>
          </li>
        ))}
      </ul>

      {page < pages ? (
        <Link {...link(page + 1)} rel="next" className={step}>
          Next
          <ChevronRight aria-hidden />
        </Link>
      ) : (
        <span aria-hidden className={cn(step, off)}>
          Next
          <ChevronRight />
        </span>
      )}
    </nav>
  )
}
