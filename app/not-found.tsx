import Link from "next/link"
import { CONTAINER } from "@/components/site/shell"
import { TONES } from "@/components/site/tone"
import { getProfile, shelvesOf } from "@/lib/catalog"
import { getStore } from "@/lib/store"
import { cn } from "@/lib/utils"

const LETTERS = ["A", "B", "C", "D"]

export default async function NotFound() {
  const store = await getStore()
  const profile = store
    ? await getProfile(store.teacherSlug).catch(() => null)
    : null
  const options = [
    { href: "/", label: "The home page" },
    ...(profile ? shelvesOf(profile) : [])
      .slice(0, 2)
      .map((s) => ({ href: `/${s.path}`, label: s.label })),
    { href: "/learn", label: "My dashboard" },
  ]

  return (
    <div data-flush className={cn("h-full bg-(--band)", TONES.test.band)}>
      <div className={cn(CONTAINER, "py-14 sm:py-20")}>
        <div className="max-w-2xl">
          <h1 className="text-[clamp(2rem,5vw,3.25rem)] leading-[1.05] font-bold tracking-[-0.02em] text-balance">
            This page is not here. Where to next?
          </h1>
          <p className="mt-3 text-lg leading-normal">
            The link may be old, or the product is no longer on sale.
          </p>
          <ul className="mt-8 divide-y divide-sheet-line overflow-hidden rounded-lg border border-sheet-line bg-card">
            {options.map((o, i) => (
              <li key={o.href}>
                <Link
                  href={o.href}
                  className="group flex items-center gap-4 px-4 py-3 text-lg font-medium outline-none hover:bg-sheet-row focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
                >
                  <span
                    aria-hidden
                    className="flex size-9 shrink-0 items-center justify-center rounded-full border-[1.5px] border-primary text-base font-bold text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground group-focus-visible:bg-primary group-focus-visible:text-primary-foreground"
                  >
                    {LETTERS[i]}
                  </span>
                  {o.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
